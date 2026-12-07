import re


SECTION_ALIASES = {
    "summary": [
        "summary", "professional summary", "career summary", "profile",
        "professional profile", "career objective", "objective",
        "about me", "about", "executive summary", "personal statement",
    ],
    "skills": [
        "skills", "technical skills", "core competencies", "key skills",
        "areas of expertise", "technologies", "tech stack", "skills summary",
        "skills and tools", "tools and technologies", "core skills",
        "technical proficiency", "technical expertise",
    ],
    "education": [
        "education", "academic qualifications", "academic background",
        "educational background", "educational qualifications",
        "academics", "qualifications", "academic profile",
        "education and training",
    ],
    "experience": [
        "experience", "work experience", "professional experience",
        "employment history", "internship experience", "work history",
        "internships", "internship", "career history", "employment",
        "relevant experience", "industry experience",
        "professional background",
    ],
    "projects": [
        "projects", "academic projects", "personal projects", "key projects",
        "selected projects", "project experience", "notable projects",
        "technical projects",
    ],
    "certifications": [
        "certifications", "certificates", "licenses", "licences",
        "professional certifications", "certifications and licenses",
        "courses", "training", "training and certifications",
        "courses and certifications",
    ],
    "achievements": [
        "achievements", "awards", "honors", "honours", "accomplishments",
        "awards and honors", "awards and achievements",
    ],
    "certifications_achievements": [
        "certifications and achievements",
        "achievements and certifications",
        "certificates and achievements",
        "certifications and awards",
    ],
    # Recognised only so they terminate the previous section instead of
    # being absorbed into it. Their content is not used.
    "other": [
        "languages", "interests", "hobbies", "hobbies and interests",
        "references", "publications", "volunteer experience", "volunteering",
        "declaration", "personal details", "personal information",
        "links", "social profiles", "extracurricular activities",
        "extracurriculars", "activities", "positions of responsibility",
        "contact", "contact information", "contact details",
    ],
}

HEADING_MAP = {
    alias: section
    for section, aliases in SECTION_ALIASES.items()
    for alias in aliases
}


def normalize_heading(line: str) -> str:
    """Normalize a possible section heading."""

    line = line.strip().lower()
    line = line.replace("&", " and ")
    line = re.sub(r"^[•●▪*\-–—#\d.)\s]+", "", line)
    line = re.sub(r"[:\-–—_=\s]+$", "", line)
    line = re.sub(r"[^a-z\s]", " ", line)

    return re.sub(r"\s+", " ", line).strip()


def match_heading(line: str):
    """Return (section, inline_content) if the line is a heading."""

    cleaned = line.strip()
    if not cleaned or len(cleaned) > 80:
        return None

    normalized = normalize_heading(cleaned)
    if normalized in HEADING_MAP:
        return HEADING_MAP[normalized], ""

    # "Skills: Python, Java" - heading and content on the same line.
    m = re.match(r"^([A-Za-z &/]{3,40}?)\s*:\s*(\S.*)$", cleaned)
    if m:
        head = normalize_heading(m.group(1))
        section = HEADING_MAP.get(head)
        if section in {"skills", "summary", "certifications"}:
            return section, m.group(2).strip()

    return None


def extract_sections(text: str):
    """Identify common resume sections.

    Lines before the first heading are returned under ``header`` (name and
    contact details); they are no longer mistaken for the summary.
    """

    sections = {"header": []}
    current = "header"

    for line in text.splitlines():
        cleaned = line.strip()
        if not cleaned:
            continue

        found = match_heading(cleaned)
        if found:
            current, inline = found
            sections.setdefault(current, [])
            if inline:
                sections[current].append(inline)
        else:
            sections.setdefault(current, []).append(cleaned)

    return {
        section: "\n".join(content).strip()
        for section, content in sections.items()
        if content or section == "header"
    }
