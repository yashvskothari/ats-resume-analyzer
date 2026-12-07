
import re

from app.schemas.resume_schema import (
    ResumeSchema,
    EducationEntry
)

from app.nlp import spacy_nlp
from app.nlp.skills_taxonomy import extract_taxonomy_skills
from app.extractors.project_extractor import extract_projects
from app.extractors.experience_extractor import (
    extract_experience_entries,
    total_experience_years,
)


def extract_email(text):
    pattern = (
        r"\b[A-Za-z0-9._%+-]+@"
        r"[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
    )

    match = re.search(pattern, text)

    return match.group(0) if match else None


def extract_phone(text):
    """Find the first plausible phone number (10-13 digits)."""

    candidates = re.finditer(
        r"(?<![\w/])(\+?\(?\d[\d\s().\-]{8,18}\d)(?![\w/])",
        text
    )

    for match in candidates:
        raw = match.group(1).strip()
        digits = re.sub(r"\D", "", raw)

        if not 10 <= len(digits) <= 13:
            continue

        # Skip year ranges such as "2016 - 2020 2021" and long ids.
        if re.fullmatch(r"(?:(?:19|20)\d{2}[\s\-]*){2,}", raw):
            continue

        return raw

    return None


def extract_links(text):
    linkedin = re.search(
        r"(?:https?://)?(?:[a-z]{2,3}\.)?linkedin\.com/(?:in|pub)/[\w\-%.]+",
        text, re.IGNORECASE
    )
    github = re.search(
        r"(?:https?://)?(?:www\.)?github\.com/[\w\-.]+",
        text, re.IGNORECASE
    )
    return (
        linkedin.group(0) if linkedin else None,
        github.group(0) if github else None,
    )


NOT_A_NAME = {
    "resume", "curriculum vitae", "cv", "professional summary", "summary",
    "contact information", "contact", "profile", "objective",
    "career objective",
}

NAME_STOP_WORDS = {
    "engineer", "developer", "analyst", "manager", "designer", "intern",
    "student", "consultant", "scientist", "full", "stack", "software",
    "data", "web", "senior", "junior", "lead", "architect",
}


def _looks_like_name(line):
    words = line.replace(",", " ").split()

    if not 2 <= len(words) <= 4:
        return False

    if any(re.search(r"[\d@/\\|:_]", w) for w in words):
        return False

    if not all(re.fullmatch(r"[A-Za-z][A-Za-z.'\-]*", w) for w in words):
        return False

    if any(w.lower() in NAME_STOP_WORDS for w in words):
        return False

    return True


def _tidy_name(line):
    line = re.sub(r"\s+", " ", line).strip(" ,-")
    # SHARMA PRIYA / PRIYA SHARMA -> Title Case when fully upper/lower.
    if line.isupper() or line.islower():
        line = line.title()
    return line


def extract_name(text, email=None):
    """Pick the most likely candidate name from the top of the resume.

    Handles names sharing a line with contact details (split on | and
    bullets) and ALL CAPS names.
    """

    lines = [l.strip() for l in text.splitlines() if l.strip()][:10]

    for line in lines:
        if line.lower().rstrip(":") in NOT_A_NAME:
            continue

        if match_heading_safe(line):
            break

        for part in re.split(r"\s*[|•·●▪]\s*", line):
            part = part.strip()
            if email and email.lower() in part.lower():
                continue
            if _looks_like_name(part):
                return _tidy_name(part)

    # Fallback: derive from the e-mail local part (priya.sharma@...).
    if email:
        local = email.split("@")[0]
        pieces = [p for p in re.split(r"[._\-]+", local) if p.isalpha()]
        if len(pieces) >= 2:
            return " ".join(p.capitalize() for p in pieces[:3])

    return None


def extract_location(header_text):
    """Rule-based 'City, State/Country' from the header (spaCy is backup)."""

    for part in re.split(r"\s*[|•·●▪]\s*|\n", header_text or ""):
        part = part.strip()
        if (
            "," in part
            and not re.search(r"[\d@/:]", part)
            and 2 <= len(part.split()) <= 5
            and all(w[:1].isupper() for w in part.replace(",", " ").split())
        ):
            return part
    return None


def match_heading_safe(line):
    from app.extractors.section_extractor import match_heading
    return match_heading(line) is not None


def extract_skills(text):
    """Taxonomy-based skill detection (see app.nlp.skills_taxonomy)."""
    return extract_taxonomy_skills(text)


DEGREE_PATTERN = re.compile(
    r"\b(?:"
    r"b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?|m\.?\s?e\.?|b\.?\s?sc|m\.?\s?sc|"
    r"b\.?\s?c\.?\s?a|m\.?\s?c\.?\s?a|b\.?\s?com|m\.?\s?com|b\.?\s?a|m\.?\s?a|"
    r"b\.?\s?b\.?\s?a|mba|ph\.?\s?d|"
    r"bachelors?|masters?|doctorate|diploma|associate|"
    r"higher secondary|secondary school|intermediate|class\s*(?:x|xii|10|12)|"
    r"(?:12|10)th|hsc|ssc|cbse|icse"
    r")\b(?:[^,|\n·—–()]*)",
    re.IGNORECASE
)

INSTITUTION_PATTERN = re.compile(
    r"[^,|·—–()\n]*\b(?:university|institute|college|school|academy|iit|nit|iiit|"
    r"polytechnic|vidyalaya)\b[^,|·—–()\n]*",
    re.IGNORECASE
)

YEAR_RANGE = re.compile(
    r"\b(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|present|ongoing|current)\b"
    r"|\b(?:expected\s+)?(?:graduation\s*:?\s*)?"
    r"(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?"
    r"(?:19|20)\d{2}\b",
    re.IGNORECASE
)

GRADE_PATTERN = re.compile(
    r"(?:cgpa|gpa|percentage|percent|grade)\s*[:\-]?\s*"
    r"([\d.]+\s*(?:/\s*[\d.]+|%)?)",
    re.IGNORECASE
)


def extract_education(education_text):
    """Split an education section into entries and parse each one.

    Handles one-line entries ("B.Tech CS, XYZ University, 2016-2020") as
    well as entries spread over several lines (degree / institution /
    year on separate lines). A new entry starts at a line with a degree
    keyword once the current entry already has one.
    """

    if not education_text:
        return []

    lines = [
        re.sub(r"^[•●▪*\-–·]\s*", "", l.strip())
        for l in education_text.splitlines()
        if l.strip()
    ]

    groups = []
    current = []

    for line in lines:
        has_degree = bool(DEGREE_PATTERN.search(line))
        current_has_degree = any(DEGREE_PATTERN.search(l) for l in current)

        if current and has_degree and current_has_degree:
            groups.append(current)
            current = [line]
        else:
            current.append(line)

    if current:
        groups.append(current)

    results = []

    for group in groups:
        blob = " | ".join(group)

        degree_match = DEGREE_PATTERN.search(blob)
        year_match = YEAR_RANGE.search(blob)
        grade_match = GRADE_PATTERN.search(blob)

        institution = None
        inst_match = INSTITUTION_PATTERN.search(blob)
        if inst_match:
            institution = inst_match.group(0).strip(" ,|-–—·")
            # Do not let the degree text leak into the institution.
            if degree_match and degree_match.group(0).strip() in institution:
                institution = institution.replace(
                    degree_match.group(0).strip(), ""
                ).strip(" ,|-–—·") or None

        degree = degree_match.group(0).strip(" ,|-–—·") if degree_match else None
        if degree and institution and institution in degree:
            degree = degree.replace(institution, "").strip(" ,|-–—·") or degree

        results.append(
            EducationEntry(
                institution=institution or None,
                degree=degree,
                graduation_year=year_match.group(0).strip() if year_match else None,
                cgpa=re.sub(r"\s+", "", grade_match.group(1)) if grade_match else None,
                details=blob,
            )
        )

    return results


def extract_achievements(text):

    if not text:
        return [], []

    certifications = []
    achievements = []

    achievement_keywords = [
        "hackathon",
        "winner",
        "award",
        "achievement",
        "participant",
        "rank",
        "finalist"
    ]

    for line in text.splitlines():

        cleaned = line.strip()

        if not cleaned:
            continue

        if any(
            keyword in cleaned.lower()
            for keyword in achievement_keywords
        ):
            achievements.append(cleaned)

        else:
            certifications.append(cleaned)

    return certifications, achievements


def _clean_lines(text):
    return [
        re.sub(r"^[•●▪*\-–·]\s*", "", l.strip()).strip()
        for l in (text or "").splitlines()
        if l.strip()
    ]


def extract_resume_information(text, sections):

    email = extract_email(text)
    header_text = sections.get("header", "")

    combined = sections.get(
        "certifications_achievements", ""
    )

    certifications, achievements = extract_achievements(
        combined
    )

    certifications.extend(_clean_lines(sections.get("certifications", "")))
    achievements.extend(_clean_lines(sections.get("achievements", "")))

    education = extract_education(
        sections.get("education", "")
    )

    projects = extract_projects(
        sections.get("projects", "")
    )

    # Projects usually list their stack in free text; detect it.
    for project in projects:
        if not project["technologies"]:
            project["technologies"] = extract_skills(
                project["name"] + " " + (project["description"] or "")
            )

    experience_text = sections.get("experience", "")
    experience_entries = extract_experience_entries(experience_text)

    linkedin, github = extract_links(text)

    # Skills come from the skills section first (accurate), and from the
    # whole document as a fallback so nothing mentioned elsewhere is lost.
    skills = extract_skills(text)

    name = (
        extract_name(header_text or text, email)
        or spacy_nlp.extract_person(header_text or text[:400])
        or extract_name(text, email)
    )
    location = extract_location(header_text) or spacy_nlp.extract_location(
        header_text
    )
    extra_skills = spacy_nlp.additional_skills(
        sections.get("skills", ""), known=skills
    )

    resume_data = ResumeSchema(
        name=name,
        location=location,
        additional_skills=extra_skills,
        email=email,
        phone=extract_phone(header_text or text) or extract_phone(text),
        linkedin=linkedin,
        github=github,

        skills=skills,

        education=education,

        experience=_clean_lines_keep_bullets(experience_text),
        experience_entries=experience_entries,
        total_experience_years=total_experience_years(experience_entries),

        projects=projects,

        certifications=list(dict.fromkeys(
            item.strip() for item in certifications if item.strip()
        )),

        achievements=list(dict.fromkeys(
            item.strip() for item in achievements if item.strip()
        )),

        summary=sections.get("summary") or None,

        raw_text=text
    )

    return resume_data


def _clean_lines_keep_bullets(text):
    return [l.strip() for l in (text or "").splitlines() if l.strip()]
