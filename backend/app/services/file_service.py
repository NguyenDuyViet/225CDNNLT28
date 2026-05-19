from io import BytesIO
from docx import Document
from fastapi import UploadFile
import fitz  # Đây là thư viện PyMuPDF vừa cài, siêu mạnh trong việc đọc PDF

class FileService:
    async def extract_text(self, file: UploadFile) -> str:
        content = await file.read()
        filename = (file.filename or "").lower()

        if filename.endswith(".pdf"):
            return self._read_pdf(content)
        if filename.endswith(".docx"):
            return self._read_docx(content)
        
        # Nếu là file txt bình thường
        return content.decode("utf-8", errors="ignore")

    def _read_pdf(self, content: bytes) -> str:
        try:
            # Dùng PyMuPDF mở luồng byte của PDF
            doc = fitz.open(stream=content, filetype="pdf")
            text = ""
            for page in doc:
                # get_text("text") sẽ bóc tách toàn bộ chữ, giữ nguyên thứ tự dòng
                text += page.get_text("text") + "\n"
            return text.strip()
        except Exception as e:
            print(f"[FILE ERROR] Lỗi khi đọc PDF bằng PyMuPDF: {e}")
            return ""

    def _read_docx(self, content: bytes) -> str:
        try:
            document = Document(BytesIO(content))
            return "\n".join(paragraph.text for paragraph in document.paragraphs).strip()
        except Exception as e:
            print(f"[FILE ERROR] Lỗi khi đọc DOCX: {e}")
            return ""

file_service = FileService()