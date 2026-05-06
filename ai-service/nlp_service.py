import re
import spacy
import logging
from typing import Tuple
from models import ExtractedData

import os
import json
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

class NLPService:
    def __init__(self):
        # 1. Initialize LLM (Gemini)
        self.gemini_api_key = os.getenv("GEMINI_API_KEY")
        self.model = None
        
        if self.gemini_api_key and self.gemini_api_key != "your_api_key_here":
            try:
                genai.configure(api_key=self.gemini_api_key)
                self.model = genai.GenerativeModel('gemini-flash-latest')
                logger.info("Gemini Flash (Stable) initialized.")
            except Exception as e:
                logger.error(f"Failed to initialize Gemini: {e}")
        else:
            logger.warning("GEMINI_API_KEY not found or default value used. Falling back to Regex/Spacy.")

        # 2. Initialize Spacy (Fallback)
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            logger.warning("Spacy model 'en_core_web_sm' not found.")
            self.nlp = None

    def extract_with_llm(self, text: str, image_bytes: bytes = None, content_type: str = None) -> Tuple[ExtractedData, float, str]:
        """
        Uses Gemini LLM to extract structured data and a clean version of the text.
        """
        prompt = """
        You are an expert insurance claim adjuster. Extract information from the insurance document provided.
        Return ONLY a JSON object with these keys: 
        - "name": Full name of the claimant or patient
        - "policy_number": Insurance policy or certificate number
        - "amount": The total claim or bill amount as a float (no currency symbols)
        - "date": The date of service or document date (format: YYYY-MM-DD)
        - "document_type": Classify as "Bill", "Prescription", or "Report"
        - "raw_text_summary": A clean, readable transcription of all the text found in the document.
        """
        
        try:
            content = [prompt]
            
            # If we have the raw image, Gemini Vision can use it for much higher accuracy
            if image_bytes and content_type and content_type.startswith('image/'):
                content.append({
                    "mime_type": content_type,
                    "data": image_bytes
                })
                prompt_suffix = "\nExtract the info directly from this image."
            else:
                # Fallback to OCR text
                content.append(f"OCR Text:\n---\n{text}\n---")
                prompt_suffix = "\nExtract the info from this OCR text."

            content[0] += prompt_suffix

            response = self.model.generate_content(
                content,
                generation_config=genai.types.GenerationConfig(
                    response_mime_type="application/json",
                ),
            )
            
            data_map = json.loads(response.text)
            
            extracted = ExtractedData(
                name=data_map.get("name"),
                policy_number=data_map.get("policy_number"),
                amount=float(data_map.get("amount")) if data_map.get("amount") else None,
                date=data_map.get("date"),
                document_type=data_map.get("document_type", "Unknown")
            )
            
            # If Gemini provided a text summary, use it as the raw text
            final_text = data_map.get("raw_text_summary", text)
            
            return extracted, 0.98, final_text
            
        except Exception as e:
            logger.error(f"LLM extraction failed: {e}")
            return self.extract_with_traditional_nlp(text)

    def extract_information(self, text: str, image_bytes: bytes = None, content_type: str = None) -> Tuple[ExtractedData, float, str]:
        """
        Extracts structured data, trying traditional OCR/Regex first and falling back to LLM if needed.
        """
        # 1. Try Traditional NLP First
        trad_extracted, trad_confidence = self.extract_with_traditional_nlp(text)[:2]
        
        # 2. If confidence is high enough, return traditional results
        # We consider > 0.8 as high enough (most fields found correctly)
        if trad_confidence >= 0.8:
            logger.info(f"Traditional extraction successful with confidence {trad_confidence}. Skipping LLM.")
            return trad_extracted, trad_confidence, text
            
        # 3. Fallback to LLM if available
        if self.model:
            logger.info(f"Traditional confidence low ({trad_confidence}). Falling back to Gemini LLM.")
            return self.extract_with_llm(text, image_bytes, content_type)
        
        # 4. Final Fallback (return traditional results even if low confidence)
        return trad_extracted, trad_confidence, text

    def extract_with_traditional_nlp(self, text: str) -> Tuple[ExtractedData, float, str]:
        """
        The original Regex + Spacy extraction logic.
        """
        name = None
        policy_number = None
        amount = None
        date = None
        
        confidence_points = 0
        total_points = 4 # One point for each field

        # --- 1. Extract using spaCy (NER) ---
        if self.nlp:
            doc = self.nlp(text)
            
            for ent in doc.ents:
                if not name and ent.label_ == "PERSON":
                    name = ent.text.strip()
                elif not date and ent.label_ == "DATE":
                    # Simple heuristic: ignore very short dates like "today"
                    if len(ent.text) > 4:
                        date = ent.text.strip()
                elif not amount and ent.label_ == "MONEY":
                    # Try to parse the amount from the money entity
                    amount_str = re.sub(r'[^\d.]', '', ent.text)
                    if amount_str:
                        try:
                            amount = float(amount_str)
                        except ValueError:
                            pass

        # --- 2. Extract/Fallback using Regex ---
        
        # Name Fallback: Look for keywords
        if not name:
            name_match = re.search(r'(?i)(?:Name|Patient|Insured|Claimant)[\s:]+([A-Za-z\s]+)(?:\n|$)', text)
            if name_match:
                name = name_match.group(1).strip()

        # Policy Number Regex: Alphanumeric strings usually with hyphens near keywords
        policy_match = re.search(r'(?i)(?:Policy|Pol|ID|Cert)[#\s:]*([A-Z0-9\-]{5,20})', text)
        if policy_match:
            policy_number = policy_match.group(1).strip()

        # Amount Fallback Regex: Looks for $ or keywords
        if not amount:
            amount_match = re.search(r'(?i)(?:Total|Amount|Due|Cost|Pay|Balance)[\s:]*\$?([\d,]+\.?\d{0,2})', text)
            if not amount_match:
                amount_match = re.search(r'\$\s*([\d,]+\.?\d{0,2})', text)
            
            if amount_match:
                try:
                    amount_str = amount_match.group(1).replace(',', '')
                    amount = float(amount_str)
                except ValueError:
                    pass

        # Date Fallback Regex: Standard date formats (MM/DD/YYYY, YYYY-MM-DD, etc.)
        if not date:
            date_match = re.search(r'\b(\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4})\b', text)
            if date_match:
                date = date_match.group(1).strip()

        # --- 3. Document Classification ---
        document_type = "Unknown"
        text_lower = text.lower()
        
        bill_keywords = ["invoice", "bill", "total due", "amount due", "balance", "charge", "fee"]
        rx_keywords = ["prescription", "rx", "dosage", "medication", "pharmacy", "refill", "mg"]
        report_keywords = ["report", "diagnosis", "consultation", "lab", "test results", "symptoms", "history"]
        
        bill_score = sum(1 for kw in bill_keywords if kw in text_lower)
        rx_score = sum(1 for kw in rx_keywords if kw in text_lower)
        report_score = sum(1 for kw in report_keywords if kw in text_lower)
        
        max_score = max(bill_score, rx_score, report_score)
        if max_score > 0:
            if max_score == bill_score: document_type = "Bill"
            elif max_score == rx_score: document_type = "Prescription"
            elif max_score == report_score: document_type = "Report"
        else:
            # Fallback heuristic
            if amount is not None: document_type = "Bill"
            else: document_type = "Report"

        # --- Calculate Confidence Score ---
        if name: confidence_points += 1
        if policy_number: confidence_points += 1
        if amount is not None: confidence_points += 1
        if date: confidence_points += 1

        confidence_score = confidence_points / total_points

        # Some minor heuristic adjustment: if the text is very short, lower confidence
        if len(text) < 20 and confidence_score > 0:
            confidence_score -= 0.2
            
        confidence_score = max(0.0, min(1.0, confidence_score)) # Clamp between 0 and 1

        extracted = ExtractedData(
            name=name,
            policy_number=policy_number,
            amount=amount,
            date=date,
            document_type=document_type
        )

        return extracted, round(confidence_score, 2), text
