
import pymupdf as fitz
from docx import Document
from io import BytesIO


def _page_text(page):
    """Read one page in a sensible order, handling two-column layouts."""

    blocks = [
        b for b in page.get_text("blocks", sort=True)
        if b[6] == 0 and b[4].strip()   # text blocks only
    ]
    if not blocks:
        return ""

    width = page.rect.width
    mid = width / 2

    left = [b for b in blocks if b[2] <= mid + 0.05 * width]
    right = [b for b in blocks if b[0] >= mid - 0.05 * width]
    spanning = [b for b in blocks if b not in left and b not in right]

    # Two columns: both halves hold a meaningful share of the text and
    # nothing (or little) straddles the centre line.
    is_two_column = (
        len(left) >= 4 and len(right) >= 4
        and len(left) + len(right) >= 0.8 * len(blocks)
        and len(spanning) <= max(2, 0.1 * len(blocks))
    )

    if is_two_column:
        top = [b for b in spanning if b[1] < min(l[1] for l in left + right)]
        rest = [b for b in blocks if b not in top]
        ordered = (
            top
            + sorted([b for b in rest if b in left], key=lambda b: (b[1], b[0]))
            + sorted([b for b in rest if b in right and b not in left],
                     key=lambda b: (b[1], b[0]))
        )
    else:
        ordered = blocks

    return "\n".join(b[4].strip() for b in ordered)


def extract_pdf_text(file_bytes: bytes):
    """Extract text from all pages of a PDF resume."""

    try:
        document = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as error:
        raise ValueError("The PDF file is corrupted or unreadable.") from error

    try:
        if document.needs_pass:
            raise ValueError("Password-protected PDFs are not supported.")

        text = [_page_text(page) for page in document]
    finally:
        document.close()

    return "\n".join(text)


def extract_docx_text(file_bytes: bytes):
    """Extract text from DOCX paragraphs and tables."""

    try:
        document = Document(BytesIO(file_bytes))
    except Exception as error:
        raise ValueError("The DOCX file is corrupted or unreadable.") from error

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
