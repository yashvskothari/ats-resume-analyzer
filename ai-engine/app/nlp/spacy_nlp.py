"""spaCy integration.

Everything here degrades gracefully: if spaCy or the ``en_core_web_sm``
model is not installed, the helpers return empty results and the
rule-based pipeline keeps working (``is_available()`` reports the state).
"""
import re
from collections import Counter
from functools import lru_cache

from app.nlp.skills_taxonomy import SKILL_ALIASES

MODEL_NAME = "en_core_web_sm"

_NLP = None
_LOAD_ERROR = None


def load():
    """Load the model once (called at startup; safe to call repeatedly)."""
    global _NLP, _LOAD_ERROR
    if _NLP is not None or _LOAD_ERROR is not None:
        return _NLP
    try:
        import spacy

        _NLP = spacy.load(MODEL_NAME, disable=["parser"])
        _NLP.add_pipe("sentencizer")
    except Exception as error:  # missing package or model
        _LOAD_ERROR = f"{type(error).__name__}: spaCy model unavailable"
        _NLP = None
    return _NLP


def is_available() -> bool:
    return load() is not None


def status() -> dict:
    load()
    return {
        "available": _NLP is not None,
        "model": MODEL_NAME if _NLP is not None else None,
        "error": _LOAD_ERROR,
    }


@lru_cache(maxsize=64)
def _doc(text: str):
    nlp = load()
    return nlp(text[:100_000]) if nlp else None


# --------------------------------------------------------------------- #
# Entity extraction
# --------------------------------------------------------------------- #

_BAD_PERSON = re.compile(r"[\d@/\\|:_]")


def extract_person(header_text: str):
    """First PERSON entity in the resume header (fallback for the name)."""
    doc = _doc(header_text or "")
    if doc is None:
        return None
    for ent in doc.ents:
        if ent.label_ == "PERSON":
            name = re.sub(r"\s+", " ", ent.text).strip()
            if 2 <= len(name.split()) <= 4 and not _BAD_PERSON.search(name):
                return name
    return None


def extract_location(header_text: str):
    """First GPE entity in the header, e.g. 'Jaipur' or 'Pune, India'."""
    doc = _doc(header_text or "")
    if doc is None:
        return None
    places = [e.text.strip() for e in doc.ents if e.label_ == "GPE"]
    if not places:
        return None
    # Join "City, Country" when they are adjacent in the text.
    first = places[0]
    if len(places) > 1 and re.search(
        re.escape(first) + r"\s*,\s*" + re.escape(places[1]), header_text
    ):
        return f"{first}, {places[1]}"
    return first


def extract_organizations(text: str):
    doc = _doc(text or "")
    if doc is None:
        return []
    return list(dict.fromkeys(e.text.strip() for e in doc.ents if e.label_ == "ORG"))


# --------------------------------------------------------------------- #
# Skills beyond the taxonomy
# --------------------------------------------------------------------- #

_KNOWN = {a.lower() for aliases in SKILL_ALIASES.values() for a in aliases} | {
    c.lower() for c in SKILL_ALIASES
}
_NOT_SKILLS = {
    "skills", "languages", "tools", "frameworks", "technologies", "databases",
    "libraries", "platforms", "other", "others", "and", "etc", "english",
    "hindi", "tamil", "french", "german", "spanish", "bengali", "marathi",
}


def additional_skills(skills_section: str, known: set | None = None):
    """Skills listed in the skills section that the taxonomy doesn't know.

    ``Languages: Python, Go`` style prefixes are removed; each remaining
    short item (<= 3 words, no sentence punctuation) is kept as written.
    """
    if not skills_section:
        return []
    known_lower = {k.lower() for k in (known or [])} | _KNOWN
    out = []
    for line in skills_section.splitlines():
        line = re.sub(r"^[•●▪*\-–·\s]+", "", line)
        if ":" in line:
            line = line.split(":", 1)[1]
        for item in re.split(r"[,;|•·/]|\s{2,}", line):
            item = item.strip(" .()-")
            if not item or len(item) > 30:
                continue
            words = item.split()
            if len(words) > 3 or item.lower() in _NOT_SKILLS:
                continue
            if item.lower() in known_lower:
                continue
            if not re.search(r"[A-Za-z]", item) or re.search(r"[.!?]$", item):
                continue
            out.append(item)
    return list(dict.fromkeys(out))


# --------------------------------------------------------------------- #
# Keyphrases (used for keyword coverage and semantic features)
# --------------------------------------------------------------------- #

_GENERIC = {
    "experience", "year", "team", "work", "company", "role", "job", "position",
    "candidate", "ability", "skill", "knowledge", "requirement", "responsibility",
    "opportunity", "environment", "etc", "plus", "bonus", "understanding",
    "strong", "excellent", "good", "great", "degree", "bachelor", "master",
    "benefit", "salary", "culture", "people", "someone", "we", "you", "who",
    "business", "client", "customer", "project", "solution",
    "nice", "solid", "proven", "proficient", "hands", "ideal", "ideally",
    "relevant", "similar", "familiarity", "exposure", "plus", "must",
    "preferred", "required", "minimum", "senior", "junior", "new", "key",
    "full", "high", "large", "small", "various", "multiple", "other",
}
_EDGE_TRIM = _GENERIC | {"skill", "skills", "technology", "technologies", "tool", "tools"}


def extract_keyphrases(text: str, top_n: int = 25):
    """Most frequent meaningful noun phrases (lemmatised, lowercase)."""
    doc = _doc(text or "")
    if doc is None:
        return []
    counts = Counter()
    for chunk in doc.noun_chunks if doc.has_annotation("DEP") else _simple_chunks(doc):
        tokens = [
            t for t in chunk
            if not (t.is_stop or t.is_punct or t.like_num or t.is_space)
        ]
        if not tokens:
            continue
        words = [t.lemma_.lower() for t in tokens]
        while words and words[0] in _EDGE_TRIM:
            words.pop(0)
        while words and words[-1] in _EDGE_TRIM:
            words.pop()
        phrase = " ".join(words)
        if (
            len(phrase) < 3
            or phrase in _GENERIC
            or len(phrase.split()) > 4
        ):
            continue
        counts[phrase] += 1
    return [p for p, _ in counts.most_common(top_n)]


def _simple_chunks(doc):
    """Noun-phrase fallback when no dependency parse is available.

    Groups consecutive NOUN/PROPN/ADJ tokens that end in a noun.
    """
    start = None
    for i, tok in enumerate(doc):
        if tok.pos_ in {"NOUN", "PROPN", "ADJ"}:
            start = i if start is None else start
            nxt = doc[i + 1] if i + 1 < len(doc) else None
            if nxt is None or nxt.pos_ not in {"NOUN", "PROPN", "ADJ"}:
                span = doc[start: i + 1]
                if any(t.pos_ in {"NOUN", "PROPN"} for t in span):
                    yield span
                start = None
        else:
            start = None


def keyphrase_coverage(jd_text: str, resume_text: str, top_n: int = 25):
    """Which important JD phrases appear (by lemma) in the resume."""
    phrases = extract_keyphrases(jd_text, top_n)
    if not phrases:
        return None
    resume_doc = _doc(resume_text or "")
    if resume_doc is None:
        return None
    resume_lemmas = " " + " ".join(
        t.lemma_.lower() for t in resume_doc if not t.is_punct
    ) + " "
    matched = [p for p in phrases if f" {p} " in resume_lemmas]
    missing = [p for p in phrases if p not in matched]
    return {
        "phrases": phrases,
        "matched": matched,
        "missing": missing,
        "coverage_percentage": round(len(matched) / len(phrases) * 100, 2),
    }
