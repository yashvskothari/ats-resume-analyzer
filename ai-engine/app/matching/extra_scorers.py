"""Deterministic scorers for the optional ATS components.

Each function returns a number between 0 and 100, or None when the
component cannot be assessed (so it is excluded rather than scored 0).
"""
import re

from app.matching.skill_matcher import get_value, normalize_skill

DEGREE_LEVELS = [
    (4, ("phd", "ph.d", "doctorate")),
    (3, ("master", "m.tech", "mtech", "m.sc", "msc", "mba", "mca", "m.e.")),
    (2, ("bachelor", "b.tech", "btech", "b.e.", "b.sc", "bsc", "bca", "be ")),
    (1, ("diploma", "associate")),
]


def _degree_level(text):
    text = (text or "").lower()
    for level, keys in DEGREE_LEVELS:
        if any(k in text for k in keys):
            return level
    return 0


def education_score(resume_data, jd_analysis):
    requirements = get_value(jd_analysis, "education_requirements", []) or []
    if not requirements:
        return None
    required_level = max((_degree_level(r) for r in requirements), default=0)
    if required_level == 0:
        return None
    education = get_value(resume_data, "education", []) or []
    candidate_level = 0
    for entry in education:
        blob = " ".join(
            str(get_value(entry, k, "") or "")
            for k in ("degree", "details", "institution")
        )
        candidate_level = max(candidate_level, _degree_level(blob))
    if candidate_level == 0:
        return 0.0
    return 100.0 if candidate_level >= required_level else round(
        candidate_level / required_level * 100, 2
    )


def project_score(resume_data, jd_analysis):
    """Share of JD skills demonstrated through project technologies."""
    jd_skills = get_value(jd_analysis, "all_skills", []) or []
    if not jd_skills:
        return None
    projects = get_value(resume_data, "projects", []) or []
    used = set()
    for p in projects:
        for t in get_value(p, "technologies", []) or []:
            c = normalize_skill(t)
            if c:
                used.add(c)
    wanted = {normalize_skill(s) for s in jd_skills if normalize_skill(s)}
    if not wanted:
        return None
    return round(len(wanted & used) / len(wanted) * 100, 2)


def keyword_score(resume_data, jd_analysis, keyphrase_coverage=None):
    """Overlap of important JD terms with the resume's full text."""
    raw = (get_value(resume_data, "raw_text", "") or "").lower()
    jd_text = (get_value(jd_analysis, "job_description", "") or "").lower()
    if not raw or not jd_text:
        return None
    stop = {
        "with", "that", "this", "have", "will", "from", "your", "their",
        "about", "which", "should", "must", "able", "work", "team", "years",
        "experience", "required", "preferred", "skills", "knowledge",
        "strong", "good", "ability", "role", "job", "position", "candidate",
    }
    words = {w for w in re.findall(r"[a-z][a-z+#.\-]{3,}", jd_text) if w not in stop}
    if not words:
        return None
    hits = sum(1 for w in words if w in raw)
    overlap = hits / len(words) * 100

    # With spaCy available, blend in coverage of the JD's key noun phrases
    # (lemma based, so "APIs" matches "API").
    if keyphrase_coverage:
        overlap = (overlap + keyphrase_coverage["coverage_percentage"]) / 2
    return round(overlap, 2)
