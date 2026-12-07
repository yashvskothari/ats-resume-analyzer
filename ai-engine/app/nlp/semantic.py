"""Semantic similarity between a resume and a job description.

Two interchangeable backends share one line-level alignment algorithm:

* ``tfidf``       - scikit-learn TF-IDF (word 1-2 grams). Always available,
                    deterministic, no model download.
* ``transformer`` - Sentence Transformers (default ``all-MiniLM-L6-v2``).
                    Optional; needs ``sentence-transformers`` and a model
                    download. Falls back to TF-IDF when unavailable.

Algorithm: every requirement-like line of the job description is compared
with every line of the resume; each requirement keeps its best match.
The mean best-match similarity is the (calibrated) semantic score, and the
per-requirement matches are returned for explainability.

Select the backend with env ``SEMANTIC_BACKEND`` = ``auto`` (default:
transformer if loadable, else tfidf) | ``tfidf`` | ``transformer``.
"""
import os
import re

MODEL_NAME = os.getenv("SEMANTIC_MODEL", "sentence-transformers/all-MiniLM-L6-v2")

# Cosine values are not comparable between backends, so each one maps its
# raw similarity range onto 0-100 with its own (heuristic) bounds.
CALIBRATION = {
    "tfidf": (0.05, 0.45),
    "transformer": (0.20, 0.70),
}

_ENCODER = None
_ENCODER_ERROR = None


def _load_encoder():
    global _ENCODER, _ENCODER_ERROR
    if _ENCODER is not None or _ENCODER_ERROR is not None:
        return _ENCODER
    try:
        from sentence_transformers import SentenceTransformer

        _ENCODER = SentenceTransformer(MODEL_NAME)
    except Exception as error:
        _ENCODER_ERROR = f"{type(error).__name__}"
    return _ENCODER


def set_encoder(encoder):
    """Inject an encoder with ``encode(list[str]) -> ndarray`` (tests)."""
    global _ENCODER, _ENCODER_ERROR
    _ENCODER, _ENCODER_ERROR = encoder, None


def status():
    wanted = os.getenv("SEMANTIC_BACKEND", "auto").lower()
    backend = _choose_backend(wanted)
    return {"backend": backend, "requested": wanted, "model": MODEL_NAME if backend == "transformer" else None,
            "transformer_error": _ENCODER_ERROR}


def _choose_backend(wanted):
    if wanted == "tfidf":
        return "tfidf"
    if _load_encoder() is not None:
        return "transformer"
    return "tfidf"


# ------------------------------------------------------------------ #
# Text preparation
# ------------------------------------------------------------------ #

def split_lines(text, min_words=3, max_lines=200):
    """Split text into bullet/sentence sized units."""
    units = []
    for raw in re.split(r"\n+", text or ""):
        raw = re.sub(r"^[\s•●▪◦*\-–·]+", "", raw).strip()
        if not raw or raw.endswith(":"):   # empty or a section heading
            continue
        for part in re.split(r"(?<=[.!?;])\s+", raw):
            part = part.strip()
            if len(part.split()) >= min_words:
                units.append(part)
    return units[:max_lines]


def _clip(value, lo=0.0, hi=1.0):
    return max(lo, min(hi, value))


def calibrate(similarity, backend):
    lo, hi = CALIBRATION[backend]
    return round(_clip((similarity - lo) / (hi - lo)) * 100, 2)


# ------------------------------------------------------------------ #
# Vectorisation per backend
# ------------------------------------------------------------------ #

def _tfidf_matrix(jd_units, resume_units):
    """Return (jd_vectors, resume_vectors) as L2-normalised matrices."""
    from sklearn.feature_extraction.text import TfidfVectorizer

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2), stop_words="english", sublinear_tf=True,
        token_pattern=r"(?u)\b[\w.+#]{2,}\b", lowercase=True,
    )
    matrix = vectorizer.fit_transform(jd_units + resume_units)
    return matrix[: len(jd_units)], matrix[len(jd_units):]


def _transformer_matrix(jd_units, resume_units):
    import numpy as np

    encoder = _load_encoder()
    vectors = np.asarray(
        encoder.encode(jd_units + resume_units, normalize_embeddings=True)
    )
    # Defensive re-normalisation (injected encoders may not normalise).
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    vectors = vectors / np.where(norms == 0, 1, norms)
    return vectors[: len(jd_units)], vectors[len(jd_units):]


def _cosine_matrix(a, b):
    product = a @ b.T
    return product.toarray() if hasattr(product, "toarray") else product


# ------------------------------------------------------------------ #
# Public API
# ------------------------------------------------------------------ #

def document_similarity(text_a, text_b):
    """TF-IDF cosine between two whole documents (0-1)."""
    if not (text_a or "").strip() or not (text_b or "").strip():
        return None
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    try:
        vectorizer = TfidfVectorizer(
            ngram_range=(1, 2), stop_words="english", sublinear_tf=True,
            token_pattern=r"(?u)\b[\w.+#]{2,}\b",
        )
        matrix = vectorizer.fit_transform([text_a, text_b])
    except ValueError:  # only stop-words / empty vocabulary
        return None
    return float(cosine_similarity(matrix[0], matrix[1])[0][0])


def semantic_analysis(jd_text, resume_text, jd_lines=None, top_k=8):
    """Line-level alignment of JD requirements against the resume.

    Returns ``None`` when either side has no usable text. ``jd_lines`` may
    supply pre-selected requirement lines (e.g. from the JD analyzer).
    """
    jd_units = jd_lines or split_lines(jd_text)
    resume_units = split_lines(resume_text)
    if not jd_units or not resume_units:
        return None

    backend = _choose_backend(os.getenv("SEMANTIC_BACKEND", "auto").lower())
    try:
        if backend == "transformer":
            jd_vec, res_vec = _transformer_matrix(jd_units, resume_units)
        else:
            jd_vec, res_vec = _tfidf_matrix(jd_units, resume_units)
    except Exception:
        # A failing transformer must never break the analysis.
        backend = "tfidf"
        try:
            jd_vec, res_vec = _tfidf_matrix(jd_units, resume_units)
        except ValueError:
            return None

    sims = _cosine_matrix(jd_vec, res_vec)
    best_idx = sims.argmax(axis=1)
    best = sims.max(axis=1)

    alignments = [
        {
            "requirement": jd_units[i],
            "best_match": resume_units[int(best_idx[i])],
            "similarity": round(float(best[i]), 3),
            "score": calibrate(float(best[i]), backend),
        }
        for i in range(len(jd_units))
    ]
    mean_best = float(best.mean())
    doc_sim = document_similarity(jd_text, resume_text)

    ordered = sorted(alignments, key=lambda a: a["similarity"])
    return {
        "backend": backend,
        "semantic_score": calibrate(mean_best, backend),
        "mean_best_similarity": round(mean_best, 3),
        "tfidf_document_similarity": round(doc_sim, 3) if doc_sim is not None else None,
        "best_aligned": list(reversed(ordered[-top_k:])),
        "weakest_aligned": ordered[:top_k],
        "lines_compared": {"job": len(jd_units), "resume": len(resume_units)},
    }
