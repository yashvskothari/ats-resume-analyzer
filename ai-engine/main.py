
from fastapi import FastAPI, UploadFile, File, HTTPException

from app.parsers.resume_parser import parse_resume
from app.preprocessing.text_cleaner import clean_text
from app.extractors.section_extractor import extract_sections
from app.extractors.information_extractor import (
    extract_resume_information
)

app = FastAPI(
    title="ATS Resume Analyzer - AI Engine",
    description="Resume parsing and information extraction service",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "ATS Resume Analyzer AI Engine is running!"
    }


@app.post("/api/v1/resume/parse")
async def parse_uploaded_resume(file: UploadFile = File(...)):

    filename = file.filename or ""

    extension = (
        "." + filename.rsplit(".", 1)[-1].lower()
        if "." in filename
        else ""
    )

    if extension not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 10 MB."
        )

    try:
        raw_text = parse_resume(file_bytes, extension)

        if not raw_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in resume."
            )

        cleaned_text = clean_text(raw_text)

        sections = extract_sections(cleaned_text)

        resume_data = extract_resume_information(
            cleaned_text,
            sections
        )

        return {
            "success": True,
            "filename": filename,
            "file_type": extension,
            "data": resume_data.model_dump()
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Unable to process this resume."
        )
