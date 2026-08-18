import os
import random
import pandas as pd

# OCR Noise confusion pairs
OCR_NOISE_MAP = {
    '0': ['O', 'o', '0'],
    'O': ['0', 'O'],
    '1': ['I', 'l', '|', '1'],
    'I': ['1', 'l', 'I'],
    'l': ['1', 'I', 'l'],
    'S': ['$', '5', 'S'],
    '$': ['S', '$'],
    'B': ['8', 'B'],
    '8': ['B', '8'],
    ',': ['.', ','],
    '.': [',', '.']
}

CURRENCIES = ["INR", "₹", "Rs.", "USD", "$", "EUR", "€", "GBP", "£", "AED"]

DATE_TEMPLATES = [
    "Date: {d:02d}/{m:02d}/{y}",
    "Dated: {y}-{m:02d}-{d:02d}",
    "Invoice Date: {d:02d}-{mon}-{y}",
    "Billing Date: {mon} {d:02d}, {y}",
    "Issue Date: {d:02d}.{m:02d}.{y}",
    "Pay Before: {d:02d}/{m:02d}/{y}",
    "Due Date: {y}-{m:02d}-{d:02d}",
    "Amount Payable By: {d:02d}-{mon}-{y}"
]

MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

VENDOR_PREFIXES = [
    "Vendor: ", "Supplier: ", "Payee: ", "Billed By: ", "Issued By: ",
    "Tax Invoice By: ", "Merchant: ", "From: ", "Company: ", ""
]

VENDOR_NAMES = [
    "Lotus Facility Services", "Western Office Mart", "Tech Solutions Inc.",
    "Global Logistics Ltd.", "Techno-Logic Solutions", "APEX CLOUD SYSTEMS PVT LTD",
    "GREENLEAF INDUSTRIES", "SHANDILYA FACILITY SERVICES", "Apex Infotech Pvt Ltd",
    "Zenith Enterprise Solutions", "Nova Office Supplies", "Titan Industrial Supplies"
]

GSTIN_PREFIXES = [
    "GSTIN: ", "Our GSTIN: ", "GSTIN of Supplier: ", "GSTIN/UIN: ", "Tax ID: ", "GST Registration: "
]

def inject_ocr_noise(text: str, prob: float = 0.10) -> str:
    """Randomly injects realistic OCR confusion noise into string chars."""
    chars = list(text)
    for i in range(len(chars)):
        c = chars[i]
        if c in OCR_NOISE_MAP and random.random() < prob:
            chars[i] = random.choice(OCR_NOISE_MAP[c])
    return "".join(chars)

def generate_augmented_date_lines(count: int = 300) -> list[dict]:
    results = []
    labels = ["INVOICE_DATE", "DUE_DATE"]
    for _ in range(count):
        y = random.randint(2023, 2026)
        m = random.randint(1, 12)
        d = random.randint(1, 28)
        mon = random.choice(MONTHS_SHORT)
        tmpl = random.choice(DATE_TEMPLATES)

        line = tmpl.format(d=d, m=m, y=y, mon=mon)

        label = "DUE_DATE" if any(k in line.lower() for k in ["due", "pay before", "payable by"]) else "INVOICE_DATE"

        if random.random() < 0.25:
            line = inject_ocr_noise(line, prob=0.08)

        results.append({"text": line, "label": label})
    return results

def generate_augmented_amount_lines(count: int = 400) -> list[dict]:
    results = []
    labels = ["TOTAL_AMOUNT", "TAX_AMOUNT"]

    total_templates = [
        "Final Amount: {curr} {val}",
        "Payable Amount: {curr} {val}",
        "Total Amount Due: {curr} {val}",
        "Net Amount: {curr} {val}",
        "Grand Total: {curr} {val}",
        "Total Payable After Tax: {curr} {val}",
        "Total: {curr} {val}"
    ]

    tax_templates = [
        "Central GST: {curr} {val}",
        "Total GST: {curr} {val}",
        "CGST: {val} {curr}",
        "SGST @ 9%: {curr} {val}",
        "IGST Tax Amount: {curr} {val}",
        "GST @18%: {curr} {val}",
        "Tax Value: {curr} {val}"
    ]

    for _ in range(count):
        val_raw = round(random.uniform(500.0, 250000.0), 2)
        curr = random.choice(CURRENCIES)

        # Format number
        if random.random() < 0.6:
            val_str = f"{val_raw:,.2f}"
        else:
            val_str = f"{int(val_raw)}"

        if random.random() < 0.5:
            tmpl = random.choice(total_templates)
            label = "TOTAL_AMOUNT"
        else:
            tmpl = random.choice(tax_templates)
            label = "TAX_AMOUNT"

        line = tmpl.format(curr=curr, val=val_str)

        if random.random() < 0.2:
            line = inject_ocr_noise(line, prob=0.08)

        results.append({"text": line, "label": label})
    return results

def generate_augmented_vendor_lines(count: int = 300) -> list[dict]:
    results = []
    for _ in range(count):
        prefix = random.choice(VENDOR_PREFIXES)
        vname = random.choice(VENDOR_NAMES)
        line = f"{prefix}{vname}"

        if random.random() < 0.2:
            line = inject_ocr_noise(line, prob=0.08)

        results.append({"text": line, "label": "VENDOR_NAME"})
    return results

def generate_augmented_gstin_lines(count: int = 250) -> list[dict]:
    results = []
    for _ in range(count):
        prefix = random.choice(GSTIN_PREFIXES)
        state_code = f"{random.randint(1, 37):02d}"
        pan_chars = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ", k=5))
        pan_nums = f"{random.randint(1000, 9999):04d}"
        pan_last = random.choice("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
        entity_code = random.choice("1234567891Z")
        check_digit = random.choice("0123456789Z")

        gstin = f"{state_code}{pan_chars}{pan_nums}{pan_last}{entity_code}{check_digit}"
        line = f"{prefix}{gstin}"

        if random.random() < 0.2:
            line = inject_ocr_noise(line, prob=0.08)

        results.append({"text": line, "label": "GSTIN"})
    return results

def generate_augmented_invoice_id_lines(count: int = 300) -> list[dict]:
    results = []
    prefixes = [
        "Invoice Code: ", "Document No: ", "GST Invoice Number: ",
        "Invoice No: ", "Bill Ref: ", "INV ID: ", "Serial No: ", "Tax Invoice #: "
    ]
    formats = [
        "GST-2026-{num:04d}", "INV/{yr}/{num:04d}", "AP/{yr}/{num:04d}",
        "TXN-{num:04d}", "GL-{num:04d}-X", "INV-{yr}-{num:03d}"
    ]

    for _ in range(count):
        prefix = random.choice(prefixes)
        fmt = random.choice(formats)
        num = random.randint(10, 9999)
        yr = random.choice(["26", "2026", "25", "2025"])

        inv_code = fmt.format(num=num, yr=yr)
        line = f"{prefix}{inv_code}"

        if random.random() < 0.2:
            line = inject_ocr_noise(line, prob=0.08)

        results.append({"text": line, "label": "INVOICE_ID"})
    return results

def generate_augmented_other_lines(count: int = 450) -> list[dict]:
    results = []
    other_samples = [
        "Prepared on behalf of supplier", "Approval Status: Pending",
        "Ship To: 11, Industrial Area, Durg", "Billed To: Accounting Department",
        "Payment Terms: Net 30 Days", "Mode of Transport: Road Freight",
        "PO Box 4521, Cyber City, Gurugram", "HSN Code: 998313",
        "Description of Goods / Services", "Quantity: 15 units",
        "Unit Price: INR 1,200.00", "Thank you for your business!",
        "Subject to Delhi Jurisdiction", "E. & O.E.",
        "Bank Details: HDFC Bank, A/C: 50200012345678, IFSC: HDFC0001234"
    ]

    for _ in range(count):
        line = random.choice(other_samples)
        if random.random() < 0.3:
            line = inject_ocr_noise(line, prob=0.08)
        results.append({"text": line, "label": "OTHER"})
    return results

def expand_dataset(input_csv: str, output_csv: str):
    """
    Ingests original dataset, generates synthetic variations,
    expands dataset to 2,500+ rows, and saves to output_csv.
    """
    print(f"Reading original dataset from {input_csv}...")
    df_orig = pd.read_csv(input_csv)
    print(f"Original dataset size: {len(df_orig)} rows.")

    augmented_rows = []
    # Add OCR noise variants of original dataset rows
    for _, row in df_orig.iterrows():
        txt, lbl = str(row['text']), str(row['label'])
        augmented_rows.append({"text": txt, "label": lbl})

        # Inject noise variant
        noisy_txt = inject_ocr_noise(txt, prob=0.10)
        if noisy_txt != txt:
            augmented_rows.append({"text": noisy_txt, "label": lbl})

    # Generate domain synthetic variations
    print("Generating synthetic domain data variations...")
    augmented_rows.extend(generate_augmented_date_lines(350))
    augmented_rows.extend(generate_augmented_amount_lines(500))
    augmented_rows.extend(generate_augmented_vendor_lines(400))
    augmented_rows.extend(generate_augmented_gstin_lines(300))
    augmented_rows.extend(generate_augmented_invoice_id_lines(350))
    augmented_rows.extend(generate_augmented_other_lines(500))

    df_aug = pd.DataFrame(augmented_rows)
    df_aug = df_aug.dropna(subset=['text', 'label']).drop_duplicates(subset=['text', 'label']).reset_index(drop=True)

    print(f"\nAugmented Dataset Generation Complete!")
    print(f"Total Rows in Augmented Dataset: {len(df_aug)}")
    print("\nClass Distribution in Augmented Dataset:")
    print("-" * 50)
    print(df_aug['label'].value_counts())
    print("-" * 50)

    os.makedirs(os.path.dirname(output_csv), exist_ok=True)
    df_aug.to_csv(output_csv, index=False)
    print(f"Saved augmented dataset to: {output_csv}")

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    input_csv = os.path.join(base_dir, "data", "labelled_lines.csv")
    output_csv = os.path.join(base_dir, "data", "labelled_lines_augmented.csv")

    expand_dataset(input_csv, output_csv)
