"""Shared matching pipeline: JD analysis -> match -> score -> tips."""
from app.analyzers.jd_analyzer import analyze_job_description
from app.matching.skill_matcher import match_resume_skills
from app.matching.experience_matcher import match_experience
from app.matching.score_calculator import calculate_ats_score
from app.matching.extra_scorers import (
    education_score,
    project_score,
    keyword_score,
)
from app.nlp import semantic, spacy_nlp
from app.recommendations.improvement_engine import generate_recommendations


def _resume_text(resume_data: dict) -> str:
    return resume_data.get("raw_text") or ""


def _nlp_recommendations(semantic_result, keywords):
    """Extra, evidence-based tips from semantic / keyword analysis."""
    recs = []
    if keywords and keywords.get("missing"):
        recs.append({
            "category": "keywords",
            "priority": "medium",
            "title": "Cover more of the job's key terms",
            "message": (
                "These important phrases from the job description do not "
                "appear in your resume: "
                + ", ".join(keywords["missing"][:6]) + "."
            ),
            "action": (
                "Where it is true, mention these terms in your summary, "
                "experience bullets or projects."
            ),
        })
    if semantic_result:
        weak = [
            a for a in semantic_result["weakest_aligned"]
            if a["score"] < 25 and len(a["requirement"].split()) >= 4
        ][:3]
        if weak:
            recs.append({
                "category": "semantic",
                "priority": "medium",
                "title": "Show evidence for weakly supported requirements",
                "message": (
                    "Nothing in your resume closely matches: "
                    + "; ".join(f'"{a["requirement"]}"' for a in weak) + "."
                ),
                "action": (
                    "Add a concrete bullet (what you did, with which tools, "
                    "and the result) for each requirement you can honestly meet."
                ),
            })
    return recs


def run_match(resume_data: dict, job_description: str) -> dict:
    jd = analyze_job_description(job_description)
    skills = match_resume_skills(resume_data, jd)
    experience = match_experience(resume_data, jd)

    resume_text = _resume_text(resume_data)
    keywords = spacy_nlp.keyphrase_coverage(job_description, resume_text)
    semantic_result = semantic.semantic_analysis(job_description, resume_text)

    score = calculate_ats_score(
        skills,
        experience,
        project_score=project_score(resume_data, jd),
        education_score=education_score(resume_data, jd),
        keyword_score=keyword_score(resume_data, jd, keywords),
        semantic_score=(
            semantic_result["semantic_score"] if semantic_result else None
        ),
    )

    recs = generate_recommendations(skills, experience, resume_data, jd)
    extra = _nlp_recommendations(semantic_result, keywords)
    if extra:
        order = {"high": 1, "medium": 2, "low": 3}
        recs["recommendations"] = sorted(
            recs["recommendations"] + extra,
            key=lambda r: order.get(r["priority"], 4),
        )
        recs["total_recommendations"] = len(recs["recommendations"])
        for level in ("high", "medium", "low"):
            recs[f"{level}_priority_count"] = sum(
                1 for r in recs["recommendations"] if r["priority"] == level
            )

    return {
        "job_analysis": jd,
        "skill_matching": skills,
        "experience_matching": experience,
        "score": score,
        "recommendations": recs,
        "semantic_analysis": semantic_result,
        "keyword_analysis": keywords,
    }
