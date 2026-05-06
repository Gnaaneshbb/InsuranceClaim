import cv2
import numpy as np
import pytesseract
from PIL import Image
import io
from pdf2image import convert_from_bytes
import logging
import sys

logger = logging.getLogger(__name__)

# Configure Tesseract path for Windows users to avoid PATH issues
if sys.platform == 'win32':
    pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

class OCRService:
    @staticmethod
    def preprocess_image(image: Image.Image) -> Image.Image:
        """
        Preprocess the image for better OCR accuracy.
        Applies grayscale conversion and Otsu's thresholding.
        """
        try:
            # Convert PIL image to OpenCV format (numpy array)
            open_cv_image = np.array(image.convert('RGB'))
            # Convert RGB to BGR 
            open_cv_image = open_cv_image[:, :, ::-1].copy()

            # 1. Convert to grayscale
            gray = cv2.cvtColor(open_cv_image, cv2.COLOR_BGR2GRAY)

            # 2. Apply thresholding (Otsu's binarization)
            # cv2.threshold returns a tuple (threshold_value, thresholded_image)
            _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)

            # Convert back to PIL Image
            preprocessed_image = Image.fromarray(thresh)
            return preprocessed_image
        except Exception as e:
            logger.error(f"Error during image preprocessing: {e}")
            # Fallback to original image if preprocessing fails
            return image

    @staticmethod
    def extract_text_from_image(image: Image.Image) -> str:
        """
        Extract text from an image using Tesseract OCR.
        """
        try:
            preprocessed_img = OCRService.preprocess_image(image)
            # config='--psm 3' assumes fully automatic page segmentation
            text = pytesseract.image_to_string(preprocessed_img, config='--psm 3')
            return text.strip()
        except Exception as e:
            logger.error(f"OCR failed. Is Tesseract installed? Error: {e}")
            raise RuntimeError(f"OCR extraction failed: {str(e)}")

    @staticmethod
    def extract_text_from_pdf(pdf_bytes: bytes) -> str:
        """
        Convert PDF to images and extract text from all pages.
        """
        try:
            # Convert PDF to a list of PIL Images
            images = convert_from_bytes(pdf_bytes)
            full_text = ""
            for img in images:
                full_text += OCRService.extract_text_from_image(img) + "\n"
            return full_text.strip()
        except Exception as e:
            logger.error(f"Failed to process PDF. Is poppler installed? Error: {e}")
            raise RuntimeError(f"PDF processing failed: {str(e)}")

    @staticmethod
    def process_file(file_bytes: bytes, content_type: str) -> str:
        """
        Determine file type and route to appropriate extraction method.
        """
        if content_type == 'application/pdf':
            return OCRService.extract_text_from_pdf(file_bytes)
        elif content_type.startswith('image/'):
            image = Image.open(io.BytesIO(file_bytes))
            return OCRService.extract_text_from_image(image)
        else:
            raise ValueError(f"Unsupported file type: {content_type}")
