
import re


# Skill names/aliases live in one shared taxonomy (also used by the resume
# extractor and the matcher) so every module spells a skill the same way.
from app.nlp.skills_taxonomy import (  # noqa: E402
    find_skill_occurrences as _taxonomy_occurrences,
)


REQUIRED_INDICATORS = [
    "required",
    "requirements",
    "must have",
    "must-have",
    "mandatory",
    "essential",
    "you have",
    "you should have",
    "proficient in",
    "strong knowledge",
    "experience with"
]

PREFERRED_INDICATORS = [
    "preferred",
    "good to have",
    "nice to have",
    "bonus",
    "desirable",
    "plus",
    "ideally",
    "familiarity with"
]

EDUCATION_KEYWORDS = [
    "bachelor",
    "master",
    "b.tech",
    "b.e.",
    "m.tech",
    "m.e.",
    "b.sc",
    "m.sc",
    "computer science",
    "information technology",
    "degree",
    "diploma",
    "phd"
]


def normalize_text(text: str) -> str:
    """Normalize whitespace and line endings."""
    text = text.replace("\r\n", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def find_skill_occurrences(text: str):
    """Find recognized technical skills in the job description.

    Returns canonical skill names and their text positions.
    """
    return _taxonomy_occurrences(text)


def find_section_heading(text: str, position: int):
    """Return the closest preceding heading-like line (lower-cased).

    A heading is a short line ending with ':' or a short line without
    bullet markers/sentence punctuation that is followed by bullet items.
    """
    lines = text[:position].split("\n")

    # The line containing the skill itself is never its own heading.
    for line in reversed(lines[:-1]):
        cleaned = line.strip()

        if not cleaned:
            continue

        is_bullet = cleaned[0] in "-*•▪"

        if not is_bullet and (
            cleaned.endswith(":") or len(cleaned.split()) <= 4
        ):
            return cleaned.lower()

    return None


def classify_skill(text: str, occurrence: dict) -> str:
    """
    Classify a skill using the sentence or nearby context.

    This is a heuristic, not a guarantee of the employer's intent.
    """
    start = occurrence["start"]
    end = occurrence["end"]

    # Use the surrounding sentence as context.
    sentence_start = max(
        text.rfind(".", 0, start),
        text.rfind("\n", 0, start),
        text.rfind(";", 0, start)
    ) + 1

    sentence_end_candidates = [
        position
        for position in [
            text.find(".", end),
            text.find("\n", end),
            text.find(";", end)
        ]
        if position != -1
    ]

    sentence_end = (
        min(sentence_end_candidates)
        if sentence_end_candidates
        else len(text)
    )

    context = text[sentence_start:sentence_end].lower()

    # Preferred indicators take priority when present
    # in the same sentence.
    if any(
        indicator in context
        for indicator in PREFERRED_INDICATORS
    ):
        return "preferred"

    if any(
        indicator in context
        for indicator in REQUIRED_INDICATORS
    ):
        return "required"

    # No indicator in the sentence itself: use the nearest
    # preceding section heading (e.g. "Requirements:").
    heading = find_section_heading(text, start)

    if heading:
        if any(i in heading for i in PREFERRED_INDICATORS):
            return "preferred"

        if any(i in heading for i in REQUIRED_INDICATORS):
            return "required"

    return "unspecified"


_YEARS = re.compile(
    r"(\d{1,2})(?:\s*(?:\+|-|–|—|to)\s*(\d{1,2}))?\s*\+?\s*(?:years?|yrs?)\b",
    re.IGNORECASE,
)
_EXPERIENCE_CONTEXT = re.compile(
    r"experience|expertise|exp\b|hands-on|background|proficien|working|"
    r"track record|worked|professional",
    re.IGNORECASE,
)
_NOT_EXPERIENCE = re.compile(
    r"years?\s+old|years?\s+of\s+age|year[- ]over[- ]year|"
    r"in\s+business|since\s+\d{4}",
    re.IGNORECASE,
)


def extract_experience_requirement(text: str):
    """Extract the minimum years of experience a job asks for.

    Understands "3+ years experience", "3-5 years of experience",
    "minimum of 2 years", "at least 4 yrs", "experience: 5 years".
    For ranges the lower bound is the requirement. When several different
    requirements are listed the smallest is used (the baseline to apply).
    """
    matches = []

    for line in text.splitlines():
        if not line.strip() or _NOT_EXPERIENCE.search(line):
            continue

        has_context = bool(_EXPERIENCE_CONTEXT.search(line))

        for match in _YEARS.finditer(line):
            before = line[max(0, match.start() - 25):match.start()].lower()
            explicit = bool(re.search(r"(minimum|min\.?|at least)\s+(of\s+)?$", before))

            if has_context or explicit:
                matches.append(int(match.group(1)))

    return min(matches) if matches else None


def extract_education_requirements(text: str):
    """Extract lines mentioning education-related requirements."""
    results = []

    for line in text.splitlines():
        cleaned = line.strip()

        if not cleaned:
            continue

        lower_line = cleaned.lower()

        if any(
            keyword in lower_line
            for keyword in EDUCATION_KEYWORDS
        ):
            results.append(cleaned)

    return list(dict.fromkeys(results))


def extract_responsibilities(text: str):
    """
    Extract bullet-style responsibility statements.

    This intentionally avoids treating every paragraph
    as a responsibility.
    """
    results = []

    for line in text.splitlines():
        cleaned = re.sub(
            r"^\s*[-*•▪]\s*",
            "",
            line
        ).strip()

        if not cleaned:
            continue

        lower_line = cleaned.lower()

        responsibility_starters = (
            "develop ",
            "design ",
            "build ",
            "create ",
            "maintain ",
            "implement ",
            "collaborate ",
            "work with ",
            "manage ",
            "analyze ",
            "test ",
            "optimize ",
            "write ",
            "debug "
        )

        if lower_line.startswith(responsibility_starters):
            results.append(cleaned)

    return list(dict.fromkeys(results))


def analyze_job_description(job_description: str):
    """
    Analyze a job description and return structured requirements.
    """
    if not job_description or not job_description.strip():
        raise ValueError("Job description cannot be empty.")

    text = normalize_text(job_description)

    occurrences = find_skill_occurrences(text)

    all_skills = []
    required_skills = []
    preferred_skills = []
    unspecified_skills = []

    for occurrence in occurrences:
        skill = occurrence["skill"]
        classification = classify_skill(text, occurrence)

        if skill not in all_skills:
            all_skills.append(skill)

        if (
            classification == "required"
            and skill not in required_skills
        ):
            required_skills.append(skill)

        elif (
            classification == "preferred"
            and skill not in preferred_skills
        ):
            preferred_skills.append(skill)

        elif classification == "unspecified":
            if skill not in unspecified_skills:
                unspecified_skills.append(skill)

    # Skills the JD mentions without any qualifier are treated as
    # required (most JDs list their stack without labelling it).
    inferred_required = [
        skill for skill in unspecified_skills
        if skill not in required_skills
        and skill not in preferred_skills
    ]
    required_skills.extend(inferred_required)

    # Do not list a skill in both categories.
    preferred_skills = [
        skill
        for skill in preferred_skills
        if skill not in required_skills
    ]

    education = extract_education_requirements(text)
    responsibilities = extract_responsibilities(text)

    return {
        "job_description": text,
        "required_skills": required_skills,
        "preferred_skills": preferred_skills,
        "all_skills": all_skills,
        "inferred_required_skills": inferred_required,
        "minimum_years_experience": (
            extract_experience_requirement(text)
        ),
        "education_requirements": education,
        "responsibilities": responsibilities,
        "total_detected_skills": len(all_skills)
    }
