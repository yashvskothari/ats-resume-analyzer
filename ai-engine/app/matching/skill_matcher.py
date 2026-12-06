
import re

from app.analyzers.jd_analyzer import SKILL_ALIASES


def get_value(data, key, default=None):
    """
    Support both dictionaries and Pydantic model objects.
    """
    if isinstance(data, dict):
        return data.get(key, default)

    return getattr(data, key, default)


def normalize_skill(value):
    """
    Convert a skill or technology name into its canonical name.
    """
    if not isinstance(value, str):
        return None

    value = value.strip()

    if not value:
        return None

    normalized = value.lower()

    for canonical, aliases in SKILL_ALIASES.items():
        accepted_names = [canonical.lower()] + [
            alias.lower() for alias in aliases
        ]

        if normalized in accepted_names:
            return canonical

    # Preserve unrecognized technologies in normalized form.
    return normalized


def collect_resume_skills(resume_data):
    """
    Collect skills from the extracted resume.

    Sources:
    - Explicit skills section
    - Project technologies

    We keep track of where each skill was found.
    """
    skill_sources = {}

    def add_skill(value, source):
        canonical = normalize_skill(value)

        if not canonical:
            return

        if canonical not in skill_sources:
            skill_sources[canonical] = []

        if source not in skill_sources[canonical]:
            skill_sources[canonical].append(source)

    # Explicitly extracted resume skills.
    resume_skills = get_value(
        resume_data,
        "skills",
        []
    ) or []

    for skill in resume_skills:
        add_skill(skill, "resume_skills")

    # Technologies extracted from projects.
    projects = get_value(
        resume_data,
        "projects",
        []
    ) or []

    for project in projects:
        technologies = get_value(
            project,
            "technologies",
            []
        ) or []

        for technology in technologies:
            add_skill(technology, "project_technologies")

    return skill_sources


def match_skill_group(required_skills, candidate_skills):
    """
    Match one group of JD skills against candidate skills.
    """
    matched = []
    missing = []

    for skill in required_skills:
        canonical = normalize_skill(skill)

        if not canonical:
            continue

        if canonical in candidate_skills:
            matched.append({
                "skill": skill,
                "evidence": candidate_skills[canonical]
            })
        else:
            missing.append(skill)

    total = len(matched) + len(missing)

    coverage = (
        round((len(matched) / total) * 100, 2)
        if total > 0
        else 0.0
    )

    return {
        "matched": matched,
        "missing": missing,
        "total": total,
        "matched_count": len(matched),
        "coverage_percentage": coverage
    }


def match_resume_skills(resume_data, jd_analysis):
    """
    Compare extracted resume skills with analyzed JD skills.

    Returns deterministic skill-matching results.
    """
    if not resume_data:
        raise ValueError("Resume data cannot be empty.")

    if not jd_analysis:
        raise ValueError("Job description analysis cannot be empty.")

    candidate_skills = collect_resume_skills(resume_data)

    required_skills = get_value(
        jd_analysis,
        "required_skills",
        []
    ) or []

    preferred_skills = get_value(
        jd_analysis,
        "preferred_skills",
        []
    ) or []

    required_result = match_skill_group(
        required_skills,
        candidate_skills
    )

    preferred_result = match_skill_group(
        preferred_skills,
        candidate_skills
    )

    return {
        "required_skills": required_result,
        "preferred_skills": preferred_result,
        "candidate_skills_found": [
            {
                "skill": skill,
                "sources": sources
            }
            for skill, sources in sorted(
                candidate_skills.items()
            )
        ],
        "total_candidate_skills_found": len(candidate_skills)
    }
