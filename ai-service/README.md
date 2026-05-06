# OCR & NLP Microservice

A production-ready Python FastAPI microservice for processing Insurance Claim documents. It uses **OpenCV** and **Tesseract** for OCR (with grayscale and thresholding preprocessing) and **spaCy** + **Regex** for NLP extraction.

## Features
- Endpoint: `POST /extract`
- Accepts image (`image/jpeg`, `image/png`) or PDF (`application/pdf`) files.
- Extracts text via Tesseract OCR (with fallback error handling).
- Extracts structured data (`name`, `policy_number`, `amount`, `date`) via spaCy NER and robust regex.
- Returns a confidence score (0.0 to 1.0) based on extraction success.
- Modular codebase separating API routes, data models, OCR logic, and NLP logic.

## Prerequisites

You need the following system dependencies installed on your machine:
- **Tesseract OCR**: Required for text extraction. (Download from [UB-Mannheim](https://github.com/UB-Mannheim/tesseract/wiki) for Windows or `sudo apt-get install tesseract-ocr` on Linux).
- **Poppler**: Required for PDF processing (`pdf2image`). (Download from [Release](https://github.com/oschwartz10612/poppler-windows/releases/) for Windows or `sudo apt-get install poppler-utils` on Linux).

## Setup & Run Instructions

1. **Create a virtual environment (Optional but recommended):**
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On Mac/Linux:
   source venv/bin/activate
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Download spaCy language model:**
   ```bash
   python -m spacy download en_core_web_sm
   ```

4. **Run the FastAPI server:**
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

## API Usage

**Endpoint:** `POST /extract`

**Request:** `multipart/form-data` with a file key `file`.

Example via curl:
```bash
curl -X POST "http://localhost:8000/extract" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@sample_claim.png"
```

**Response Format:**
```json
{
  "raw_text": "Patient Name: John Doe\nPolicy #: AB-12345\nTotal Amount: $5000.00\nDate: 2026-04-20",
  "extracted_data": {
    "name": "John Doe",
    "policy_number": "AB-12345",
    "amount": 5000.0,
    "date": "2026-04-20"
  },
  "confidence_score": 1.0
}
```

## Modular Structure

- `main.py`: Entry point for the FastAPI server. Defines routing and request validation.
- `models.py`: Pydantic definitions for the expected response and extracted data payload, providing API auto-documentation and type safety.
- `ocr_service.py`: Contains `OCRService` class responsible for OpenCV pre-processing and Tesseract OCR interaction.
- `nlp_service.py`: Contains `NLPService` class combining `spaCy` NER and smart regex heuristics to robustly extract targeted fields.
