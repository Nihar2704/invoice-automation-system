import cv2
import numpy as np
from PIL import Image

def cv2_to_pil(cv_img: np.ndarray) -> Image.Image:
    """Converts OpenCV image array (BGR or Grayscale) to PIL Image."""
    if len(cv_img.shape) == 2:
        return Image.fromarray(cv_img)
    elif cv_img.shape[2] == 3:
        return Image.fromarray(cv2.cvtColor(cv_img, cv2.COLOR_BGR2RGB))
    elif cv_img.shape[2] == 4:
        return Image.fromarray(cv2.cvtColor(cv_img, cv2.COLOR_BGRA2RGBA))
    return Image.fromarray(cv_img)

def pil_to_cv2(pil_img: Image.Image) -> np.ndarray:
    """Converts PIL Image to OpenCV BGR or Grayscale array."""
    img_np = np.array(pil_img)
    if len(img_np.shape) == 2:
        return img_np
    elif img_np.shape[2] == 3:
        return cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
    elif img_np.shape[2] == 4:
        return cv2.cvtColor(img_np, cv2.COLOR_RGBA2BGRA)
    return img_np

def deskew_image(cv_img: np.ndarray) -> np.ndarray:
    """
    Detects skew angle in a text image using minimum area bounding rectangle
    and rotates the image to straighten the text lines.
    """
    try:
        if len(cv_img.shape) == 3:
            gray = cv2.cvtColor(cv_img, cv2.COLOR_BGR2GRAY)
        else:
            gray = cv_img.copy()

        # Invert colors so text is white on black background
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)[1]

        # Find non-zero pixel coordinates
        pts = cv2.findNonZero(thresh)
        if pts is None:
            return cv_img

        rect = cv2.minAreaRect(pts)
        angle = rect[-1]

        # Normalize angle output
        if angle < -45:
            angle = -(90 + angle)
        elif angle > 45:
            angle = 90 - angle

        # Only deskew if there is a noticeable angle (between 0.5 and 30 degrees)
        if abs(angle) > 0.5 and abs(angle) < 30.0:
            h, w = cv_img.shape[:2]
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, angle, 1.0)
            cv_img = cv2.warpAffine(cv_img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    except Exception as e:
        print(f"Image Preprocessing Warning: Deskewing skipped due to: {e}")
    return cv_img

def enhance_contrast_clahe(cv_img: np.ndarray) -> np.ndarray:
    """
    Applies CLAHE (Contrast Limited Adaptive Histogram Equalization)
    to balance uneven illumination and shadows across camera photos or scans.
    """
    try:
        if len(cv_img.shape) == 3:
            # Convert to LAB color space and apply CLAHE to the L (Lightness) channel
            lab = cv2.cvtColor(cv_img, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            cl = clahe.apply(l)
            limg = cv2.merge((cl, a, b))
            return cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
        else:
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            return clahe.apply(cv_img)
    except Exception as e:
        print(f"Image Preprocessing Warning: CLAHE enhancement skipped: {e}")
        return cv_img

def reduce_noise_bilateral(cv_img: np.ndarray) -> np.ndarray:
    """
    Applies a bilateral filter to smooth out paper grain and background noise
    while preserving sharp text line edges.
    """
    try:
        return cv2.bilateralFilter(cv_img, d=7, sigmaColor=50, sigmaSpace=50)
    except Exception as e:
        print(f"Image Preprocessing Warning: Noise reduction skipped: {e}")
        return cv_img

def preprocess_image_for_ocr(pil_img: Image.Image, enable_deskew: bool = True) -> Image.Image:
    """
    Full OpenCV OCR preprocessing pipeline:
    1. Conversion to OpenCV BGR matrix
    2. Deskewing (if enabled)
    3. CLAHE Contrast Balancing
    4. Bilateral Noise Reduction
    5. Conversion back to PIL Image
    """
    try:
        cv_img = pil_to_cv2(pil_img)

        if enable_deskew:
            cv_img = deskew_image(cv_img)

        cv_img = enhance_contrast_clahe(cv_img)
        cv_img = reduce_noise_bilateral(cv_img)

        return cv2_to_pil(cv_img)
    except Exception as e:
        print(f"OCR Preprocessing Pipeline Error: {e}. Returning original image.")
        return pil_img

if __name__ == "__main__":
    print("OpenCV Image Preprocessing Module Loaded Successfully!")
