
import re

from app.schemas.resume_schema import (
    ResumeSchema,
    EducationEntry
)

from app.extractors.project_extractor import extract_projects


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
    "AWS": ["aws"],
    "Machine Learning": ["machine learning"],
    "Deep Learning": ["deep learning"],
    "Artificial Intelligence": ["artificial intelligence"],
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
    "Node.js": ["node.js", "nodejs"],
    "Clerk": ["clerk"],
    "Vercel": ["vercel"],
    "EmailJS": ["emailjs"],
    "Jupyter Notebook": ["jupyter notebook"]
}


def extract_email(text):
    pattern = (
        r"\b[A-Za-z0-9._%+-]+@"
        r"[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
    )

    match = re.search(pattern, text)

    return match.group(0) if match else None


def extract_phone(text):
    pattern = (
        r"(?<!\w)"
        r"(?:\+?\d{1,3}[-.\s]?)?"
        r"(?:\(?\d{2,5}\)?[-.\s]?)?"
        r"\d{3,5}[-.\s]?\d{4}"
        r"(?!\w)"
    )

    match = re.search(pattern, text)

    return match.group(0).strip() if match else None


def extract_name(text, email=None):

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    ignored = {
        "resume",
        "curriculum vitae",
        "professional summary",
        "contact information"
    }

    for line in lines[:6]:

        if email and email.lower() in line.lower():
            continue

        if "@" in line or re.search(r"\d{5,}", line):
            continue

        if line.lower().rstrip(":") in ignored:
            continue

        if len(line) > 60 or re.search(r"\d", line):
            continue

        words = line.split()

        if 2 <= len(words) <= 4:
            return line

    return None


def extract_skills(text):

    normalized_text = text.lower()
    found_skills = set()

    for canonical, aliases in SKILL_ALIASES.items():

        for alias in aliases:

            pattern = (
                r"(?<![a-z0-9+#])"
                + re.escape(alias)
                + r"(?![a-z0-9+#])"
            )

            if re.search(pattern, normalized_text):
                found_skills.add(canonical)
                break

    return sorted(found_skills)


def extract_education(education_text):

    if not education_text:
        return []

    lines = [
        line.strip()
        for line in education_text.splitlines()
        if line.strip()
    ]

    entries = []
    current = None

    for line in lines:

        if current is None:
            current = line

        elif line.lower().startswith(("cgpa:", "gpa:", "percentage:")):
            current += " | " + line

        else:
            entries.append(current)
            current = line

    if current:
        entries.append(current)

    results = []

    for entry in entries:

        year_match = re.search(
            r"\b(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|present|ongoing)\b",
            entry,
            re.IGNORECASE
        )

        cgpa_match = re.search(
            r"(?:cgpa|gpa)\s*:\s*([\d.]+\s*(?:/\s*[\d.]+)?)",
            entry,
            re.IGNORECASE
        )

        results.append(
            EducationEntry(
                institution=(
                    entry.split("—")[0].strip()
                    if "—" in entry
                    else None
                ),
                degree=None,
                graduation_year=(
                    year_match.group(0)
                    if year_match else None
                ),
                cgpa=(
                    cgpa_match.group(1)
                    if cgpa_match else None
                ),
                details=entry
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


def extract_resume_information(text, sections):

    email = extract_email(text)

    combined = sections.get(
        "certifications_achievements", ""
    )

    certifications, achievements = extract_achievements(
        combined
    )

    certifications.extend(
        sections.get("certifications", "").splitlines()
    )

    achievements.extend(
        sections.get("achievements", "").splitlines()
    )

    education = extract_education(
        sections.get("education", "")
    )

    projects = extract_projects(
        sections.get("projects", "")
    )

    resume_data = ResumeSchema(
        name=extract_name(text, email),
        email=email,
        phone=extract_phone(text),

        skills=extract_skills(text),

        education=education,

        experience=(
            sections.get("experience", "").splitlines()
        ),

        projects=projects,

        certifications=[
            item.strip()
            for item in certifications
            if item.strip()
        ],

        achievements=[
            item.strip()
            for item in achievements
            if item.strip()
        ],

        summary=sections.get("summary") or None,

        raw_text=text
    )

    return resume_data
