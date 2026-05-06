from io import BytesIO

from docx import Document
from fastapi import UploadFile
from pypdf import PdfReader


class FileService:
    async def extract_text(self, file: UploadFile) -> str:
        content = await file.read()
        filename = (file.filename or "").lower()

        if filename.endswith(".pdf"):
            return self._read_pdf(content)
        if filename.endswith(".docx"):
            return self._read_docx(content)
        return content.decode("utf-8", errors="ignore")

    def _read_pdf(self, content: bytes) -> str:
        reader = PdfReader(BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()

    def _read_docx(self, content: bytes) -> str:
        document = Document(BytesIO(content))
        return "\n".join(paragraph.text for paragraph in document.paragraphs).strip()


file_service = FileService()
