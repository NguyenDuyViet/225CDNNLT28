import json
import logging
from io import BytesIO
from typing import Optional

from pypdf import PdfReader
from docx import Document

logger = logging.getLogger(__name__)


class CVProcessingService:
    """Service to process CV files and extract text content"""

    @staticmethod
    def _normalize_pdf_bytes(file_content: bytes) -> bytes:
        """Strip leading junk bytes so pypdf sees a valid %PDF header."""
        start = file_content.find(b"%PDF")
        if start < 0:
            raise ValueError("File is not a valid PDF")
        if start > 0:
            logger.warning("Trimmed %d leading bytes before PDF header", start)
            return file_content[start:]
        return file_content

    @staticmethod
    def extract_text_from_pdf(file_content: bytes) -> str:
        """Extract text from PDF file"""
        try:
            file_content = CVProcessingService._normalize_pdf_bytes(file_content)
            pdf_reader = PdfReader(BytesIO(file_content))
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            return text.strip()
        except Exception as e:
            logger.error(f"Error extracting text from PDF: {e}")
            raise ValueError(f"Failed to extract text from PDF: {str(e)}")

    @staticmethod
    def extract_text_from_docx(file_content: bytes) -> str:
        """Extract text from DOCX file"""
        try:
            doc = Document(BytesIO(file_content))
            text = ""
            for paragraph in doc.paragraphs:
                if paragraph.text.strip():
                    text += paragraph.text + "\n"
            return text.strip()
        except Exception as e:
            logger.error(f"Error extracting text from DOCX: {e}")
            raise ValueError(f"Failed to extract text from DOCX: {str(e)}")

    @staticmethod
    def extract_cv_text(filename: str, file_content: bytes) -> str:
        """Extract text from CV file (PDF or DOCX)"""
        filename_lower = filename.lower()
        
        if filename_lower.endswith('.pdf'):
            return CVProcessingService.extract_text_from_pdf(file_content)
        elif filename_lower.endswith('.docx') or filename_lower.endswith('.doc'):
            return CVProcessingService.extract_text_from_docx(file_content)
        else:
            raise ValueError("Unsupported file format. Please upload PDF or DOCX file.")


cv_processing_service = CVProcessingService()
