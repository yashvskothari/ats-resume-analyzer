
import re


# Technical skills and their commonly used variations.
# Keep canonical names consistent with the resume extractor.
SKILL_ALIASES = {
    "Python": ["python"],
    "Java": ["java"],
    "C": ["c programming"],
    "C++": ["c++"],
    "JavaScript": ["javascript", "js"],
    "TypeScript": ["typescript"],
    "React": ["react", "react.js", "reactjs"],
    "Node.js": ["node.js", "nodejs"],
    "Express.js": ["express.js", "express"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3"],
    "Tailwind CSS": ["tailwind css", "tailwind"],
    "SQL": ["sql"],
    "MySQL": ["mysql"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MongoDB": ["mongodb"],
    "Prisma": ["prisma"],
    "Git": ["git"],
    "GitHub": ["github"],
    "Docker": ["docker"],
    "AWS": ["aws", "amazon web services"],
    "Machine Learning": ["machine learning"],
    "Deep Learning": ["deep learning"],
    "Artificial Intelligence": [
        "artificial intelligence",
        "ai"
    ],
    "Data Structures": ["data structures"],
    "Algorithms": ["algorithms"],
    "REST API": ["rest api", "restful api"],
    "Redux": ["redux"],
    "FastAPI": ["fastapi"],
    "Django": ["django"],
    "Flask": ["flask"],
    "TensorFlow": ["tensorflow"],
    "PyTorch": ["pytorch"],
    "Socket.io": ["socket.io"],
    "Power BI": ["power bi"],
    "DAX": ["dax"],
    "Power Query": ["power query"],
    "Salesforce": ["salesforce"],
    "JWT": ["jwt"],
    "Figma": ["figma"],
    "Clerk": ["clerk"],
    "Vercel": ["vercel"],
    "EmailJS": ["emailjs"],
    "Jupyter Notebook": ["jupyter notebook"]
}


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
    """
    Find recognized technical skills in the job description.

    Returns canonical skill names and their text positions.
    """
    occurrences = []

    for canonical, aliases in SKILL_ALIASES.items():
        for alias in aliases:
            pattern = (
                r"(?<![a-z0-9+#])"
                + re.escape(alias)
                + r"(?![a-z0-9+#])"
            )

            for match in re.finditer(
                pattern,
                text,
                re.IGNORECASE
            ):
                occurrences.append({
                    "skill": canonical,
                    "start": match.start(),
                    "end": match.end()
                })

    # Remove duplicate matches for the same skill.
    unique = {}

    for item in occurrences:
        key = (
            item["skill"],
            item["start"],
            item["end"]
        )
        unique[key] = item

    return sorted(
        unique.values(),
        key=lambda item: item["start"]
    )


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

    # If no explicit classification is found, keep it
    # in the general skills list only.
    return "unspecified"


def extract_experience_requirement(text: str):
    """Extract an explicitly stated minimum experience requirement."""
    patterns = [
        r"\b(\d+)\s*\+?\s*years?\s+of\s+experience\b",
        r"\bminimum\s+of\s+(\d+)\s*\+?\s*years?\b",
        r"\bat\s+least\s+(\d+)\s*\+?\s*years?\b"
    ]

    matches = []

    for pattern in patterns:
        for match in re.finditer(
            pattern,
            text,
            re.IGNORECASE
        ):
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
        "minimum_years_experience": (
            extract_experience_requirement(text)
        ),
        "education_requirements": education,
        "responsibilities": responsibilities,
        "total_detected_skills": len(all_skills)
    }
