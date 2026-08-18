# Project Development Journey: From Scratch to Production MVP
*A Step-by-Step Historical Guide of System Building*

---

## 1. Introduction
This document provides a chronological record of the development of the **Smart Invoice Automation Platform**, tracking its implementation from setup through model training, backend pipeline development, user interface design, and final optimization.

---

## 2. Phase 1: Environment Setup & Project Conception (Week 1)

### 2.1 Project Objectives
The project was designed to automate the Accounts Payable (AP) ingestion process. We defined the following target folder structure:
*   `src/`: Backend logic modules.
*   `data/`: Database files and line-label datasets.
*   `models/`: Trained model binaries and vectorizers.
*   `reports/`: Documentation and slide decks.

### 2.2 Virtual Environment & Dependencies
We configured a virtual environment (`.venv`) using Python 3.10 and initialized dependencies in `requirements.txt`:
*   `streamlit`: User interface.
*   `scikit-learn`: Feature extraction and modeling.
*   `pymupdf`: PDF text and image extraction.
*   `plotly`: Analytics visualizations.
*   `joblib`: Model persistence.

---

## 3. Phase 2: Dataset Curation & Model Training (Week 1)

```text
               +-------------------------------------------+
               |           DATASET & MODEL STAGE           |
               +-------------------------------------------+
               | 1. Ingest labelled_lines.csv (502 lines)  |
               | 2. Lowercase and normalize digits         |
               | 3. Fit Word + Char TF-IDF Vectorizers     |
               | 4. Train Multiclass Logistic Regression    |
               | 5. Export joblib binaries (98% Accuracy)  |
               +-------------------------------------------+
```

### 3.1 Dataset Profiling
We used a curated dataset of **502 annotated invoice line strings** (`data/labelled_lines.csv`) mapping text lines to 8 target categories:
*   `VENDOR_NAME`, `INVOICE_ID`, `INVOICE_DATE`, `DUE_DATE`, `TOTAL_AMOUNT`, `TAX_AMOUNT`, `GSTIN`, and `OTHER`.

### 3.2 Preprocessing & Feature Engineering
1.  **Text Normalization**: Line text was converted to lowercase, and digits were normalized to zero tokens to preserve format structures (e.g. `24/08/2026` becomes `00/00/0000`).
2.  **TF-IDF Feature Union**:
    *   **Word Vectorizer**: Tokenized word sequences (n-gram range 1-2) to capture keyword vocabularies (e.g. `total due`, `gstin`).
    *   **Character Vectorizer**: Tokenized sub-word character segments (n-gram range 1-5) to capture localized layout patterns (e.g. slashes `/`, decimals `.`, and colons `:`).

### 3.3 Training & Validation
The dataset was split into an 80/20 train/test distribution. An optimized Logistic Regression classifier with balanced class weights was fitted on the training set, achieving a **98.00% accuracy and F1-score**. The model and vectorizer binaries were saved to the `models/` directory.

---

## 4. Phase 3: Parsing Engine & Canonicalization (Week 2)

```text
               +-------------------------------------------+
               |             PIPELINE STAGE                |
               +-------------------------------------------+
               | 1. PDF Text extraction (fitz / OCR)       |
               | 2. Predict labels on split lines          |
               | 3. Regex value extraction (Dates/Amounts) |
               | 4. Canonicalize (ISO dates, float vals)   |
               +-------------------------------------------+
```

### 4.1 Document Ingestion
We implemented PyMuPDF (`fitz`) to extract digital text layers from PDF invoices. We also added an image-rasterization fallback that converts PDF pages into in-memory images and runs Tesseract OCR when no digital text layer is present.

### 4.2 Machine Learning Inference
The pipeline splits raw text blocks into discrete lines and processes them through the classification model to predict semantic labels and confidence scores.

### 4.3 Regex Extraction & Formatting
We implemented regular expressions to parse values from classified lines:
*   **Dates**: Captured varying formats (e.g. `DD/MM/YYYY`, `YYYY-MM-DD`, `DD-MMM-YY`).
*   **Amounts**: Isolated numerical sequences, ignoring currency symbols (e.g. `₹`, `Rs.`) and commas.
*   **GSTIN**: Mapped 15-character Indian tax identifier formats.

### 4.4 Canonicalization
The system standardizes values:
*   Dates are converted to ISO standard `YYYY-MM-DD`.
*   Amounts are cleaned and parsed as floats.
*   Vendor names are mapped to unique catalog references (e.g. `VENDOR_TECH_SOLUTIONS_INC`).

---

## 5. Phase 4: Local Storage & Risk Validation (Week 3)

```text
               +-------------------------------------------+
               |             STORAGE STAGE                 |
               +-------------------------------------------+
               | 1. Build SQLite database schema           |
               | 2. Store extracted metadata + raw text    |
               | 3. Implement duplicate billing checks     |
               | 4. Write database transactional tests     |
               +-------------------------------------------+
```

### 5.1 SQLite Schema Design
We built `src/database.py` to manage local data storage. The schema records the document's file name, extracted fields, classification confidence, verification status, ingestion timestamps, and the original raw text.

### 5.2 Duplicate Transaction Filter
To prevent double-billing, we implemented checking logic in `src/duplicate_detection.py`. It runs database queries to check if an incoming invoice shares the same `vendor_name`, `invoice_date`, and `total_amount` as an existing record.

---

## 6. Phase 5: Streamlit Interface Development (Week 3)

We built the frontend portal (`app.py`) to align with the visual specifications of the AP workflow:

1.  **Dashboard**: Shows summary cards for processed invoices, total expenditure, average confidence, and duplicate warnings. It features interactive Plotly graphs and a styled ledger table.
2.  **Upload Invoice**: A clean ingestion panel with model sensitivity controls and file uploader widgets.
3.  **Extraction Result**: Renders field extraction values, confidence percentages, and status badges directly after processing.
4.  **Human Verification (HITL)**: Displays the document page rendering on the left panel (using PyMuPDF image conversion) and editable text inputs on the right panel, allowing staff to review and update values.
5.  **Model Performance**: Displays validation metrics and a Plotly Confusion Matrix heatmap.
6.  **Invoice History & Export Data**: Searchable database ledger grids supporting CSV and JSON downloads.

---

## 7. Phase 6: Optimization & Theme Locking (Week 4)

In the final phase, we resolved several system bugs and optimized performance:

*   **HTML Markdown Parsing Bug**: Streamlit's markdown parser treated indented HTML lines as code blocks. We created the `st_html` helper function to strip leading indentation before rendering HTML nodes.
*   **CSS Wildcard Override Clash**: Scoped font-family rules to container selectors (e.g. `.main`, `.sidebar`) to prevent overriding Streamlit's native icon glyph sets.
*   **Low Contrast in Browser Dark Mode**: Scoped custom CSS property overrides under `.main` and added a `.streamlit/config.toml` configuration to lock the theme to light mode, keeping all widget labels and warning alerts readable.
*   **Dynamic Database Seeder**: Expanded the database seeder to parse the 10 test PDF invoices programmatically using the ML pipeline and seed 18 historical records, populating the ledger database with exactly **25 records** on startup.
*   **Operational Benchmarking**: Verified the pipeline's performance, measuring a **0.396-second** average processing speed per document.
