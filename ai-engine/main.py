import logging
from fastapi import FastAPI, UploadFile, File, Form, HTTPException

from app.parsers.resume_parser import parse_resume
from app.preprocessing.text_cleaner import clean_text
from app.extractors.section_extractor import extract_sections
from app.extractors.information_extractor import (
    extract_resume_information
)
from app.analyzers.jd_analyzer import analyze_job_description
from app.pipeline import run_match
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from contextlib import asynccontextmanager

from app.nlp import semantic, spacy_nlp


@asynccontextmanager
async def lifespan(_app):
    spacy_nlp.load()  # warm the model once at startup
    yield


app = FastAPI(
    lifespan=lifespan,
    title="ATS Resume Analyzer - AI Engine",
    description="Resume parsing and information extraction service",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class JobRequest(BaseModel):
    job_description: str


class MatchRequest(BaseModel):
    resume_data: dict
    job_description: str


def parse_bytes(file_bytes: bytes, filename: str) -> dict:
    extension = (
        "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    )
    if extension not in [".pdf", ".docx"]:
        raise HTTPException(400, "Only PDF and DOCX files are supported.")
    if not file_bytes:
        raise HTTPException(400, "Uploaded file is empty.")
    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(413, "File size must not exceed 10 MB.")
    raw_text = parse_resume(file_bytes, extension)
    if not raw_text.strip():
        raise HTTPException(422, "No readable text found. Scanned/image-only resumes are not supported; upload a text-based PDF or DOCX.")
    cleaned = clean_text(raw_text)
    sections = extract_sections(cleaned)
    return extract_resume_information(cleaned, sections).model_dump()


@app.get("/api/v1/health")
def health():
    return {
        "success": True,
        "status": "healthy",
        "service": "ai-engine",
        "nlp": spacy_nlp.status(),
        "semantic": semantic.status(),
    }


@app.post("/api/v1/job/analyze")
def analyze_job(request: JobRequest):
    try:
        return {"success": True, "data": analyze_job_description(request.job_description)}
    except ValueError as error:
        raise HTTPException(400, str(error))


@app.post("/api/v1/match")
def match(request: MatchRequest):
    try:
        return {"success": True, "data": run_match(request.resume_data, request.job_description)}
    except ValueError as error:
        raise HTTPException(400, str(error))


@app.post("/api/v1/analyze")
async def analyze(file: UploadFile = File(...), job_description: str = Form(...)):
    """Full pipeline: parse the resume, then match it to the job."""
    if not job_description.strip():
        raise HTTPException(400, "Job description cannot be empty.")
    try:
        resume_data = parse_bytes(await file.read(), file.filename or "")
        result = run_match(resume_data, job_description)
    except HTTPException:
        raise
    except ValueError as error:
        raise HTTPException(422, str(error))
    except Exception as error:
        logging.exception("Resume analysis failed")
        raise HTTPException(
            status_code=422,
            detail="Unable to analyze this resume."
        )
    return {
        "success": True,
        "filename": file.filename,
        "data": {"resume": resume_data, **result},
    }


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
                detail="No readable text found. Scanned/image-only resumes are not supported; upload a text-based PDF or DOCX."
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

    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error))

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Unable to process this resume."
        )
