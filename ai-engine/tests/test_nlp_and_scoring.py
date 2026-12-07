import numpy as np
import pytest

from app.matching.score_calculator import calculate_ats_score
from app.nlp import semantic, spacy_nlp
from app.nlp.skills_taxonomy import extract_taxonomy_skills
from app.pipeline import run_match

RESUME = {
    "raw_text": (
        "Built REST APIs with Node.js and React serving 50k users.\n"
        "Deployed services on AWS using Docker and CI/CD pipelines.\n"
        "B.Tech in Computer Science from a reputed university.\n"
    ),
    "skills": ["Node.js", "React", "AWS", "Docker"],
    "education": [{"degree": "B.Tech in Computer Science", "details": "B.Tech in Computer Science"}],
    "experience": ["Engineer - Jan 2019 - Present"],
    "total_experience_years": 7.9,
    "projects": [{"name": "App", "technologies": ["React"]}],
    "summary": None,
}
JD = (
    "Requirements:\n- 3+ years experience with React and Node.js\n"
    "- Experience deploying containers with Docker on AWS\n"
    "- Knowledge of Kubernetes orchestration\nBachelor degree in Computer Science."
)


def test_taxonomy_precision():
    found = extract_taxonomy_skills("We excel in Python, scikit-learn, CI/CD and C++; Node.js")
    assert {"Python", "Scikit-learn", "CI/CD", "C++", "Node.js"} <= set(found)
    assert "Excel" not in found           # verb, not the spreadsheet
    assert "Java" not in extract_taxonomy_skills("JavaScript developer")


def test_spacy_ner_and_additional_skills():
    if not spacy_nlp.is_available():
        pytest.skip("spaCy model not installed")
    assert spacy_nlp.extract_person("Priya Sharma\nJaipur, India") == "Priya Sharma"
    assert "Jaipur" in spacy_nlp.extract_location("Priya Sharma | Jaipur, India")
    extra = spacy_nlp.additional_skills("Languages: Python, Elixir\nTools: Git, Notion")
    assert "Elixir" in extra and "Notion" in extra and "Python" not in extra


def test_keyphrase_coverage_is_lemma_based():
    if not spacy_nlp.is_available():
        pytest.skip("spaCy model not installed")
    cov = spacy_nlp.keyphrase_coverage("We build microservice architectures.", "Designed microservices architecture.")
    assert cov["coverage_percentage"] > 0


def test_tfidf_semantic_ranks_relevant_resume_higher():
    good = semantic.semantic_analysis(JD, RESUME["raw_text"])
    bad = semantic.semantic_analysis(JD, "Managed retail store inventory and cashier schedules daily.\nTrained new staff on point of sale tools.")
    assert good["semantic_score"] > bad["semantic_score"]
    assert good["backend"] == "tfidf" or good["backend"] == "transformer"


def test_transformer_backend_with_injected_encoder(monkeypatch):
    class Fake:
        def encode(self, texts, normalize_embeddings=True):
            vocab = ["docker", "react", "kubernetes", "degree"]
            return np.array([[float(v in t.lower()) + 0.01 for v in vocab] for t in texts])

    monkeypatch.setenv("SEMANTIC_BACKEND", "transformer")
    semantic.set_encoder(Fake())
    try:
        out = semantic.semantic_analysis(JD, RESUME["raw_text"])
        assert out["backend"] == "transformer"
        assert 0 <= out["semantic_score"] <= 100
    finally:
        semantic.set_encoder(None)
        semantic._ENCODER_ERROR = None


def test_transformer_failure_falls_back_to_tfidf(monkeypatch):
    class Broken:
        def encode(self, *a, **k):
            raise RuntimeError("boom")

    monkeypatch.setenv("SEMANTIC_BACKEND", "transformer")
    semantic.set_encoder(Broken())
    try:
        assert semantic.semantic_analysis(JD, RESUME["raw_text"])["backend"] == "tfidf"
    finally:
        semantic.set_encoder(None)


def test_score_weights_and_complete_flag():
    skills = {"required_skills": {"total": 2, "coverage_percentage": 50}}
    exp = {"required_years": 3, "detected_years": 5, "status": "meets_requirement"}
    score = calculate_ats_score(skills, exp, 50, 100, 60, 80)
    assert score["score_type"] == "complete"
    assert sum(c["weight"] for c in score["components"].values()) == 100
    assert 0 <= score["ats_score"] <= 100
    assert "semantic_similarity" in score["components"]


def test_run_match_end_to_end():
    out = run_match(RESUME, JD)
    assert out["score"]["score_type"] == "complete"
    assert out["experience_matching"]["status"] == "meets_requirement"
    assert "Kubernetes" in out["skill_matching"]["required_skills"]["missing"]
    assert out["semantic_analysis"]["lines_compared"]["job"] >= 3
    assert out["keyword_analysis"] is None or "missing" in out["keyword_analysis"]
    # deterministic
    assert run_match(RESUME, JD)["score"]["ats_score"] == out["score"]["ats_score"]
