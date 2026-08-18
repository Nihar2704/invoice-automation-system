import os
import fitz  # PyMuPDF
import pdfplumber
import pytesseract
from PIL import Image
import io
from image_preprocessing import preprocess_image_for_ocr

# Auto-locate Tesseract OCR on Windows systems
TESSERACT_PATHS = [
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    r"C:\Users\nihar\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"
]

for path in TESSERACT_PATHS:
    if os.path.exists(path):
        pytesseract.pytesseract.tesseract_cmd = path
        break

def extract_text_from_pdf(filepath: str) -> str:
    """
    Extracts text from a digital PDF using pdfplumber or PyMuPDF as fallback.
    """
    text = ""
    try:
        with pdfplumber.open(filepath) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        print(f"Error extracting text with pdfplumber: {e}")
        
    if not text.strip():
        try:
            doc = fitz.open(filepath)
            for page in doc:
                page_text = page.get_text()
                if page_text:
                    text += page_text + "\n"
        except Exception as e:
            print(f"Error extracting text with PyMuPDF: {e}")
            
    return text

def extract_text_via_ocr_from_pdf(filepath: str, apply_preprocessing: bool = True) -> str:
    """
    Converts scanned PDF pages to images, applies OpenCV preprocessing (deskewing, CLAHE, noise filtering),
    and applies Tesseract OCR.
    """
    text = ""
    try:
        doc = fitz.open(filepath)
        for page_num in range(len(doc)):
            page = doc[page_num]
            pix = page.get_pixmap(dpi=200)
            img_data = pix.tobytes("png")
            img = Image.open(io.BytesIO(img_data))
            
            if apply_preprocessing:
                img = preprocess_image_for_ocr(img)
            
            page_text = pytesseract.image_to_string(img)
            if page_text:
                text += page_text + "\n"
    except pytesseract.TesseractNotFoundError:
        raise RuntimeError("Tesseract OCR is not installed or not in the PATH. "
                           "Please install Tesseract OCR (Windows) or configure pytesseract.tesseract_cmd.")
    except Exception as e:
        print(f"Error performing OCR on PDF: {e}")
    return text

def extract_text_from_image(filepath: str, apply_preprocessing: bool = True) -> str:
    """
    Extracts text from image files (PNG, JPG, JPEG) using OpenCV preprocessing and Tesseract OCR.
    """
    try:
        img = Image.open(filepath)
        if apply_preprocessing:
            img = preprocess_image_for_ocr(img)
        text = pytesseract.image_to_string(img)
        return text
    except pytesseract.TesseractNotFoundError:
        raise RuntimeError("Tesseract OCR is not installed or not in the PATH. "
                           "Please install Tesseract OCR (Windows) or configure pytesseract.tesseract_cmd.")
    except Exception as e:
        print(f"Error performing OCR on image: {e}")
        return ""

def extract_raw_text(filepath: str) -> str:
    """
    Detects the file type and extracts raw text accordingly.
    Automatically switches to OCR if a PDF contains no digital text layers.
    """
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"File not found: {filepath}")
        
    _, ext = os.path.splitext(filepath.lower())
    
    if ext == '.pdf':
        print(f"Extracting text from digital PDF: {filepath}")
        text = extract_text_from_pdf(filepath)
        
        if not text.strip():
            print("No digital text found. Falling back to OpenCV Preprocessed OCR on PDF pages...")
            text = extract_text_via_ocr_from_pdf(filepath)
        return text
    elif ext in ['.png', '.jpg', '.jpeg', '.tiff', '.bmp']:
        print(f"Running OpenCV Preprocessed OCR on image file: {filepath}")
        return extract_text_from_image(filepath)
    else:
        raise ValueError(f"Unsupported file format: {ext}. Only PDFs and images are supported.")

def extract_lines_with_bboxes(filepath: str):
    """
    Extracts line items along with normalized bounding box ratios (x0_ratio, y0_ratio, x1_ratio, y1_ratio)
    relative to the document dimensions.
    Returns list of tuples: (raw_line, cleaned_line, (x0_r, y0_r, x1_r, y1_r))
    """
    from preprocessing import clean_text
    
    line_tuples = []
    if not os.path.exists(filepath):
        return line_tuples

    _, ext = os.path.splitext(filepath.lower())

    if ext == '.pdf':
        try:
            doc = fitz.open(filepath)
            for page in doc:
                rect = page.rect
                pw, ph = rect.width, rect.height
                if pw == 0 or ph == 0:
                    pw, ph = 1.0, 1.0
                
                # Extract text words with coordinates (x0, y0, x1, y1, word, block_no, line_no, word_no)
                words = page.get_text("words")
                if words:
                    lines_dict = {}
                    for w in words:
                        x0, y0, x1, y1, word, block_no, line_no, _ = w
                        key = (block_no, line_no)
                        if key not in lines_dict:
                            lines_dict[key] = {"words": [], "x0": x0, "y0": y0, "x1": x1, "y1": y1}
                        else:
                            lines_dict[key]["words"].append(word)
                            lines_dict[key]["x0"] = min(lines_dict[key]["x0"], x0)
                            lines_dict[key]["y0"] = min(lines_dict[key]["y0"], y0)
                            lines_dict[key]["x1"] = max(lines_dict[key]["x1"], x1)
                            lines_dict[key]["y1"] = max(lines_dict[key]["y1"], y1)

                    for key, val in lines_dict.items():
                        raw_line = " ".join(val["words"]).strip()
                        if raw_line:
                            cleaned = clean_text(raw_line)
                            if cleaned.strip():
                                bbox_r = (
                                    round(val["x0"] / pw, 4),
                                    round(val["y0"] / ph, 4),
                                    round(val["x1"] / pw, 4),
                                    round(val["y1"] / ph, 4)
                                )
                                line_tuples.append((raw_line, cleaned, bbox_r))
        except Exception as e:
            print(f"Error extracting bboxes with PyMuPDF: {e}")

    # Fallback if line_tuples is empty (or image files)
    if not line_tuples:
        raw_text = extract_raw_text(filepath)
        for line in raw_text.split('\n'):
            stripped = line.strip()
            if stripped:
                cleaned = clean_text(stripped)
                if cleaned.strip():
                    line_tuples.append((stripped, cleaned, None))

    return line_tuples

def split_and_clean_lines(raw_text: str):
    """
    Splits raw text into lines and cleans each line, returning pairs of (raw_line, cleaned_line).
    Backwards compatibility function.
    """
    from preprocessing import clean_text
    
    lines = raw_text.split('\n')
    line_pairs = []
    
    for line in lines:
        stripped = line.strip()
        if stripped:
            cleaned = clean_text(stripped)
            if cleaned.strip():
                line_pairs.append((stripped, cleaned))
                
    return line_pairs

if __name__ == "__main__":
    print("Text extraction and OCR preprocessing module ready.")
