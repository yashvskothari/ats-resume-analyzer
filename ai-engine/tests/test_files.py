"""End-to-end tests with real generated PDF/DOCX files."""
from io import BytesIO

import pymupdf
import pytest
from docx import Document
from fastapi.testclient import TestClient

from main import app
from app.parsers.resume_parser import parse_resume

client = TestClient(app)

JD = "Requirements:\n- 3+ years experience with React and Node.js\n- TypeScript\nNice to have:\n- Kubernetes"

LEFT = ["Priya Sharma", "priya@example.com", "+91 98765 43210", "SKILLS",
        "React, Node.js, TypeScript", "Docker, AWS", "EDUCATION",
        "B.Tech in Computer Science, MNIT Jaipur, 2016 - 2020"]
RIGHT = ["EXPERIENCE", "Software Engineer, TechNova - Jan 2021 - Present",
         "- Built React dashboards", "- Wrote Node.js APIs", "PROJECTS",
         "Expense Tracker", "Built with React and PostgreSQL."]


def two_column_pdf():
    doc = pymupdf.open()
    page = doc.new_page()
    for i, t in enumerate(LEFT):
        page.insert_textbox(pymupdf.Rect(40, 40 + i * 40, 280, 75 + i * 40), t, fontsize=10)
    for i, t in enumerate(RIGHT):
        page.insert_textbox(pymupdf.Rect(320, 40 + i * 40, 570, 75 + i * 40), t, fontsize=10)
    data = doc.tobytes()
    doc.close()
    return data


def simple_docx():
    d = Document()
    d.add_paragraph("Rahul Verma")
    d.add_paragraph("rahul@gmail.com | 9812345678")
    d.add_paragraph("SKILLS")
    d.add_paragraph("Python, SQL, React")
    d.add_paragraph("EXPERIENCE")
    d.add_paragraph("Analyst, Infosys - Mar 2019 - Present")
    table = d.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text = "Tool"
    table.rows[0].cells[1].text = "Tableau"
    buf = BytesIO()
    d.save(buf)
    return buf.getvalue()


def post(name, data, jd=JD):
    return client.post("/api/v1/analyze", files={"file": (name, data)},
                       data={"job_description": jd})


def test_two_column_reading_order():
    text = parse_resume(two_column_pdf(), ".pdf")
    assert text.index("EDUCATION") < text.index("EXPERIENCE")  # left column first
    assert text.index("B.Tech") < text.index("Software Engineer")


def test_two_column_full_pipeline():
    r = post("cv.pdf", two_column_pdf())
    assert r.status_code == 200, r.text
    d = r.json()["data"]
    assert d["resume"]["name"] == "Priya Sharma"
    assert d["resume"]["experience_entries"][0]["start_date"] == "Jan 2021"
    assert 0 <= d["score"]["ats_score"] <= 100


def test_docx_full_pipeline():
    r = post("cv.docx", simple_docx())
    assert r.status_code == 200, r.text
    d = r.json()["data"]["resume"]
    assert d["name"] == "Rahul Verma"
    assert d["phone"] == "9812345678"
    assert "Tableau" in d["raw_text"]  # table content captured


def test_scanned_pdf_rejected_with_clear_message():
    doc = pymupdf.open()
    doc.new_page()  # no text layer
    r = post("scan.pdf", doc.tobytes())
    assert r.status_code == 422
    assert "scanned" in r.json()["detail"].lower()


@pytest.mark.parametrize("name,data", [("bad.pdf", b"not a pdf"), ("bad.docx", b"not a zip")])
def test_corrupt_files(name, data):
    assert post(name, data).status_code in (400, 422)


def test_unsupported_extension_and_empty_jd():
    assert post("x.txt", b"hello").status_code == 400
    assert post("cv.docx", simple_docx(), jd="   ").status_code == 400
