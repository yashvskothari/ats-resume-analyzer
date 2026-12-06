
import fitz
from docx import Document
from io import BytesIO


def extract_pdf_text(file_bytes: bytes):
    """Extract text from all pages of a PDF resume."""

    text = []
    
    document = fitz.open(stream=file_bytes, filetype="pdf")

    try:
        for page in document:
            page_text = page.get_text("text")
            text.append(page_text)
    finally:
        document.close()

    return "\n".join(text)


def extract_docx_text(file_bytes: bytes):
    """Extract text from DOCX paragraphs and tables."""

    document = Document(BytesIO(file_bytes))

    text = []

    # Extract paragraphs
    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            text.append(paragraph.text)

    # Extract table content
    for table in document.tables:
        for row in table.rows:
            row_text = [
                cell.text.strip()
                for cell in row.cells
                if cell.text.strip()
            ]

            if row_text:
                text.append(" | ".join(row_text))

    return "\n".join(text)


def parse_resume(file_bytes: bytes, extension: str):
    """Select the appropriate parser based on file extension."""

    extension = extension.lower()

    if extension == ".pdf":
        return extract_pdf_text(file_bytes)

    elif extension == ".docx":
        return extract_docx_text(file_bytes)

    else:
        raise ValueError("Unsupported file format")
