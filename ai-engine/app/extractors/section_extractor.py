
import re


SECTION_ALIASES = {
    "summary": [
        "summary",
        "professional summary",
        "profile",
        "career objective",
        "objective",
        "about me"
    ],

    "skills": [
        "skills",
        "technical skills",
        "core competencies",
        "key skills",
        "areas of expertise"
    ],

    "education": [
        "education",
        "academic qualifications",
        "academic background",
        "educational background"
    ],

    "experience": [
        "experience",
        "work experience",
        "professional experience",
        "employment history",
        "internship experience"
    ],

    "projects": [
        "projects",
        "academic projects",
        "personal projects",
        "key projects"
    ],

    "certifications": [
        "certifications",
        "certificates",
        "licenses",
        "professional certifications"
    ],

    "achievements": [
        "achievements",
        "awards",
        "honors",
        "accomplishments"
    ],

    "certifications_achievements": [
        "certifications & achievements",
        "certifications and achievements"
    ]
}


def normalize_heading(line: str) -> str:
    """Normalize a possible section heading."""

    line = line.strip().lower()

    line = re.sub(r"^[•●▪*-]+\s*", "", line)
    line = re.sub(r"[:\s]+$", "", line)

    return re.sub(r"\s+", " ", line)


def extract_sections(text: str):
    """Identify common resume sections."""

    lines = text.splitlines()

    heading_map = {
        alias: section
        for section, aliases in SECTION_ALIASES.items()
        for alias in aliases
    }

    sections = {}
    current_section = "summary"

    for line in lines:

        cleaned = line.strip()

        if not cleaned:
            continue

        normalized = normalize_heading(cleaned)

        if normalized in heading_map:

            current_section = heading_map[normalized]

            sections.setdefault(current_section, [])

        else:

            sections.setdefault(current_section, [])
            sections[current_section].append(cleaned)

    return {
        section: "\n".join(content).strip()
        for section, content in sections.items()
    }
