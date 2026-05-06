import logging
import traceback
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse

from models import ExtractionResponse
from ocr_service import OCRService
from nlp_service import NLPService

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = FastAPI(
    title="OCR & NLP Microservice",
    description="Production-ready FastAPI microservice for Insurance Claim document extraction.",
    version="1.0.0"
)

# Initialize NLP Service once on startup
nlp_service = NLPService()

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/extract", response_model=ExtractionResponse)
async def extract_document_info(file: UploadFile = File(...)):
    """
    Endpoint to process an image or PDF, perform OCR, and extract structured data.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Check supported content types
    allowed_types = ['image/jpeg', 'image/png', 'application/pdf']
    if file.content_type not in allowed_types:
         raise HTTPException(status_code=415, detail=f"Unsupported file type '{file.content_type}'. Allowed types: {allowed_types}")
         
    try:
        logger.info(f"Processing file: {file.filename} ({file.content_type})")
        
        # Read file into memory
        file_bytes = await file.read()
        
        # 1. OCR Extraction
        try:
            raw_text = OCRService.process_file(file_bytes, file.content_type)
        except Exception as ocr_err:
            logger.warning(f"Tesseract OCR failed: {ocr_err}. Will attempt LLM-only extraction.")
            raw_text = ""

        # 2. NLP Extraction (Hybrid: Traditional -> LLM Fallback)
        try:
            extracted_data, confidence_score, final_text = nlp_service.extract_information(
                raw_text, 
                image_bytes=file_bytes, 
                content_type=file.content_type
            )
            
            # Use the best available text (could be from Gemini if OCR failed)
            raw_text = final_text
            
            # If everything failed to find data, and we have no text, then we fail
            if not raw_text.strip() and confidence_score < 0.3:
                 return JSONResponse(status_code=422, content={"detail": "Document is unreadable. No text found and AI extraction failed."})

        except Exception as nlp_err:
             logger.error(f"NLP Failure: {nlp_err}")
             traceback.print_exc()
             raise HTTPException(status_code=500, detail="Failed to process document via AI engine.")

        # 3. Return structured response
        response = ExtractionResponse(
            raw_text=raw_text,
            extracted_data=extracted_data,
            confidence_score=confidence_score
        )
        
        logger.info(f"Extraction successful. Confidence: {confidence_score}")
        return response

    except HTTPException as http_exc:
        # Re-raise HTTP exceptions
        raise http_exc
    except Exception as e:
        logger.error(f"Unexpected error processing document: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="An unexpected internal error occurred during processing.")

if __name__ == "__main__":
    import uvicorn
    # Run server locally for development/testing
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
