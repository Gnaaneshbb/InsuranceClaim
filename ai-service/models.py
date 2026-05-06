from pydantic import BaseModel, Field
from typing import Optional

class ExtractedData(BaseModel):
    name: Optional[str] = Field(None, description="Name of the claimant or insured person")
    policy_number: Optional[str] = Field(None, description="Insurance policy number")
    amount: Optional[float] = Field(None, description="Total claim amount")
    date: Optional[str] = Field(None, description="Date of the claim or service")
    document_type: Optional[str] = Field(None, description="Classified type of document (Bill, Prescription, Report)")

class ExtractionResponse(BaseModel):
    raw_text: str = Field(..., description="Raw text extracted via OCR")
    extracted_data: ExtractedData
    confidence_score: float = Field(..., description="Overall confidence score of the extraction (0.0 to 1.0)")
