# Smart Invoice Automation System - Enterprise AP Portal

An advanced, end-to-end Machine Learning and OCR-driven Accounts Payable (AP) automation platform. This system utilizes digitized text layers, OpenCV CLAHE image enhancement, 3-line sliding context windows, character-level TF-IDF feature unions, and an optimized Logistic Regression classifier to achieve **99.13% semantic classification accuracy** for extracting invoice fields.

---

## 🚀 Architectural Options & User Interfaces

This system offers **two production interface implementations**:

1. **React 18 + Tailwind CSS Single-Page Application (Enterprise Full-Stack Stack)**:
   - **Frontend**: Vite + React 18 + Lucide Icons + Tailwind CSS (`frontend/`)
   - **Backend**: FastAPI REST API (`api/main.py`) running on `http://127.0.0.1:8000`
   - **Visual Theme**: 100% matched to Streamlit's `#12142B` dark navy sidebar & light slate card styling.
2. **Streamlit Multi-Page Portal (Rapid Python Interface)**:
   - Run directly using `streamlit run app.py`.

---

## 🛠️ How to Run

### Option 1: React 18 SPA + FastAPI Backend (Recommended)

1. **Start FastAPI REST Server**:
   ```powershell
   .venv\Scripts\uvicorn api.main:app --reload --port 8000
   ```
2. **Start React Vite Frontend**:
   ```powershell
   cd frontend
   npm run dev
   ```
3. Open `http://localhost:5173` in your web browser.

---

### Option 2: Streamlit Application

```powershell
.venv\Scripts\streamlit run app.py
```

---

## 📊 Model Classification Performance

The trained classifier categorizes lines into 8 semantic classes: `VENDOR_NAME`, `INVOICE_ID`, `INVOICE_DATE`, `DUE_DATE`, `TOTAL_AMOUNT`, `TAX_AMOUNT`, `GSTIN`, and `OTHER`.

| Metric | Score |
|---|---|
| **Overall Accuracy** | **99.13%** |
| **Dataset Size** | 2,286 Augmented Samples |
| **Average Document Extraction Confidence** | **92.88%** |

---

## 🗄️ SQLite Database Schema

The database table `invoices` persists all records and processing runs:

| Field | Type | Description |
|---|---|---|
| `id` | INTEGER | Primary Key (autoincrement) |
| `file_name` | TEXT | Source invoice filename |
| `invoice_id` | TEXT | Extracted Invoice Number |
| `vendor_name` | TEXT | Extracted Vendor / Merchant Name |
| `canonical_vendor_id` | TEXT | Standardized Vendor Identifier Key |
| `invoice_date` | TEXT | Standardized Date (YYYY-MM-DD) |
| `due_date` | TEXT | Standardized Due Date (YYYY-MM-DD) |
| `total_amount` | REAL | Total Invoice Amount (Numeric) |
| `tax_amount` | REAL | Total Tax Amount (Numeric) |
| `currency` | TEXT | Currency Code (INR, USD, EUR) |
| `gstin` | TEXT | Tax Registration ID / GSTIN |
| `status` | TEXT | Pending Review / Verified |
| `duplicate_flag` | INTEGER | 1 if duplicate detected, else 0 |
| `average_confidence` | REAL | Document-level average OCR confidence |
| `created_at` | TEXT | Record Creation Timestamp |
