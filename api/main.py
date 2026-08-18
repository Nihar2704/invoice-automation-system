import os
import sys
import shutil
import tempfile
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Ensure src directory is in sys.path
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(base_dir)
sys.path.append(os.path.join(base_dir, "src"))

from src.prediction import InvoiceParserPipeline
from src.database import (
    save_invoice, update_invoice, get_all_invoices, get_invoice_by_id, delete_invoice, to_float
)
from src.duplicate_detection import check_duplicate_invoice

app = FastAPI(
    title="Smart Invoice Automation System API",
    description="Enterprise REST API for AI Invoice Text Extraction, Classification, and Verification",
    version="2.0.0"
)

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure raw invoices directory exists and mount static files route
raw_invoices_dir = os.path.join(base_dir, "data", "raw_invoices")
os.makedirs(raw_invoices_dir, exist_ok=True)
app.mount("/raw_invoices", StaticFiles(directory=raw_invoices_dir), name="raw_invoices")

# Initialize ML Invoice Parser Pipeline
pipeline = InvoiceParserPipeline()

@app.get("/")
def read_root():
    return {
        "system": "Smart Invoice Automation System API",
        "status": "Online",
        "version": "2.0.0",
        "docs": "/docs"
    }

@app.get("/api/v1/stats")
def get_dashboard_stats():
    """Returns overall real-time SQLite database KPIs."""
    invoices = get_all_invoices()
    processed_count = len(invoices)
    verified_count = sum(1 for i in invoices if i.get("status") == "Verified")
    pending_count = sum(1 for i in invoices if i.get("status") == "Pending Review")
    dup_count = sum(1 for i in invoices if i.get("duplicate_flag") == 1)

    valid_confs = [to_float(i.get("average_confidence"), 0.0) for i in invoices if to_float(i.get("average_confidence"), 0.0) > 0]
    avg_conf = (sum(valid_confs) / len(valid_confs)) if valid_confs else 0.0

    total_volume_amount = sum(to_float(i.get("total_amount"), 0.0) for i in invoices)

    return {
        "total_processed": processed_count,
        "verified_count": verified_count,
        "pending_count": pending_count,
        "duplicate_count": dup_count,
        "average_confidence": avg_conf,
        "total_volume_amount": total_volume_amount
    }

@app.get("/api/v1/invoices")
def list_invoices():
    """Retrieves all invoice records sorted by ID descending."""
    return get_all_invoices()

@app.get("/api/v1/invoices/{record_id}")
def get_invoice(record_id: int):
    """Retrieves a single invoice record by ID."""
    invoice = get_invoice_by_id(record_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice record not found")
    return invoice

@app.post("/api/v1/extract")
async def extract_invoice(file: UploadFile = File(...)):
    """
    Ingests an uploaded invoice PDF/image file, runs OCR extraction and line classification,
    checks duplicate records, saves to SQLite database, and returns extraction results.
    """
    suffix = os.path.splitext(file.filename)[1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        shutil.copyfileobj(file.file, temp_file)
        temp_path = temp_file.name

    try:
        result = pipeline.process_invoice(temp_path)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])

        vals = result["extracted_values"]
        dup, high_dup = check_duplicate_invoice(
            vals.get("canonical_vendor_id"),
            vals.get("invoice_id"),
            vals.get("total_amount")
        )
        is_duplicate = bool(dup or high_dup)

        record_id = save_invoice(result, is_duplicate)

        # Save raw invoice copy for document preview serving
        persisted_filename = f"{record_id}_{file.filename}"
        persisted_path = os.path.join(raw_invoices_dir, persisted_filename)
        shutil.copy(temp_path, persisted_path)

        file_url = f"/raw_invoices/{persisted_filename}"

        return {
            "record_id": record_id,
            "is_duplicate": is_duplicate,
            "file_url": file_url,
            "extraction": result
        }

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@app.put("/api/v1/invoices/{record_id}")
def verify_invoice(record_id: int, payload: dict):
    """
    Updates invoice fields after human audit and sets status to Verified.
    """
    invoice = get_invoice_by_id(record_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice record not found")

    update_invoice(record_id, payload, status="Verified")
    updated = get_invoice_by_id(record_id)
    return {
        "success": True,
        "message": "Invoice fields updated and marked as Verified.",
        "invoice": updated
    }

@app.delete("/api/v1/invoices/{record_id}")
def remove_invoice(record_id: int):
    """Deletes an invoice record."""
    invoice = get_invoice_by_id(record_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice record not found")

    delete_invoice(record_id)
    return {"success": True, "message": f"Invoice record {record_id} deleted."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api.main:app", host="127.0.0.1", port=8000, reload=True)
