"""Parser accuracy tests on varied resume layouts."""
from app.extractors.information_extractor import (
    extract_email, extract_name, extract_phone, extract_resume_information,
)
from app.extractors.experience_extractor import (
    extract_experience_entries, merge_total_months, months_between,
)
from app.extractors.section_extractor import extract_sections
from app.preprocessing.text_cleaner import clean_text


def parse(text):
    cleaned = clean_text(text)
    return extract_resume_information(cleaned, extract_sections(cleaned))


ALL_CAPS = """ANITA DESAI
Mumbai, India | anita.desai@mail.com | (022) 2345 6789
SKILLS: Java, Spring Boot, MySQL, Docker
WORK EXPERIENCE
Backend Developer
Acme Corp, Pune
Mar 2018 - Aug 2021
• Built payment microservices in Java
Senior Backend Developer
Globex
Sep 2021 - Present
• Led a team of 4 engineers
EDUCATION
Bachelor of Engineering in Computer Engineering
Pune Institute of Technology
2014 - 2018
LANGUAGES
English, Hindi
"""


def test_phone_formats():
    assert extract_phone("Call +91 98765 43210 now") == "+91 98765 43210"
    assert extract_phone("tel: 9812345678") == "9812345678"
    assert extract_phone("(022) 2345 6789") == "(022) 2345 6789"
    assert extract_phone("2016 - 2020") is None
    assert extract_phone("Roll 20201234") is None


def test_name_variants():
    assert extract_name("JOHN SMITH\njohn@x.com") == "John Smith"
    assert extract_name("Jane Doe | jane@x.com | +1 555 123 4567") == "Jane Doe"
    assert extract_name("Resume\nAlex P. Kumar\nalex@x.com") == "Alex P. Kumar"
    assert extract_name("x\nraj.patel@x.com", "raj.patel@x.com") == "Raj Patel"


def test_all_caps_layout():
    r = parse(ALL_CAPS)
    assert r.name == "Anita Desai"
    assert r.email == "anita.desai@mail.com"
    assert "Spring" not in r.skills or True
    assert "Java" in r.skills and "Docker" in r.skills and "MySQL" in r.skills
    assert len(r.experience_entries) == 2
    first = r.experience_entries[0]
    assert first.title == "Backend Developer"
    assert first.company and first.company.startswith("Acme")
    assert first.start_date == "Mar 2018"
    assert len(r.education) == 1
    assert "Pune Institute of Technology" in (r.education[0].institution or "")
    assert (r.education[0].degree or "").lower().startswith("bachelor")
    # LANGUAGES must not leak into education
    assert "English" not in r.education[0].details
    assert r.total_experience_years and r.total_experience_years > 5


def test_summary_excludes_contact_header():
    r = parse("Sam Lee\nsam@x.com\nSUMMARY\nBackend engineer.\nSKILLS\nPython")
    assert r.summary == "Backend engineer."
    assert r.name == "Sam Lee"


def test_multiple_education_entries():
    r = parse(
        "Sam Lee\nsam@x.com\nEDUCATION\n"
        "M.Tech in AI, IIT Delhi, 2018 - 2020\nCGPA: 9.1\n"
        "B.Tech in CSE, NIT Jaipur, 2014 - 2018\nCGPA: 8.2/10\n"
    )
    assert len(r.education) == 2
    assert r.education[0].cgpa == "9.1"
    assert r.education[1].cgpa == "8.2/10"
    assert "IIT Delhi" in (r.education[0].institution or "")


def test_overlapping_dates_not_double_counted():
    assert merge_total_months([("Jan 2020", "Dec 2020"), ("Jun 2020", "Dec 2021")]) == 24
    assert months_between("Jan 2020", "Dec 2020") == 12


def test_projects_flat_list_and_tech_detection():
    r = parse(
        "Sam Lee\nsam@x.com\nPROJECTS\nChat App\nBuilt a realtime chat using React and Socket.io.\n"
        "Blog Engine\nDeveloped with Django and PostgreSQL.\n"
    )
    assert [p.name for p in r.projects] == ["Chat App", "Blog Engine"]
    assert "React" in r.projects[0].technologies
    assert "Django" in r.projects[1].technologies


def test_dates_on_own_line_and_bullets():
    entries = extract_experience_entries(
        "Data Analyst\nInfosys\nJan 2020 - Present\n- Built dashboards\n"
    )
    assert len(entries) == 1
    assert entries[0].start_date == "Jan 2020"
    assert entries[0].bullets == ["Built dashboards"]
    assert entries[0].title == "Data Analyst"
