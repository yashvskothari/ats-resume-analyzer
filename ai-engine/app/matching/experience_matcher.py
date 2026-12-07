
import re


def get_value(data, key, default=None):
    """Support dictionaries and Pydantic model objects."""
    if isinstance(data, dict):
        return data.get(key, default)

    return getattr(data, key, default)


def extract_years_of_experience(text):
    """
    Extract explicitly stated years of professional experience.

    Examples:
    - 2 years of experience
    - 3+ years experience
    - 5 years of professional experience

    Does not calculate duration from employment dates.
    """
    if not isinstance(text, str) or not text.strip():
        return []

    patterns = [
        r"\b(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+"
        r"(?:of\s+)?(?:professional\s+)?experience\b",

        r"\bexperience\s+of\s+(\d+(?:\.\d+)?)\s*\+?\s*years?\b",

        r"\bminimum\s+of\s+(\d+(?:\.\d+)?)\s*\+?\s*years?\b",

        r"\bat\s+least\s+(\d+(?:\.\d+)?)\s*\+?\s*years?\b"
    ]

    found_years = []

    for pattern in patterns:
        for match in re.finditer(
            pattern,
            text,
            re.IGNORECASE
        ):
            found_years.append(float(match.group(1)))

    return found_years


def match_experience(resume_data, jd_analysis):
    """
    Compare explicitly stated resume experience with
    the minimum experience required by the job description.
    """
    experience_lines = get_value(
        resume_data,
        "experience",
        []
    ) or []

    summary = get_value(
        resume_data,
        "summary",
        ""
    ) or ""

    # Examine experience entries and summary separately.
    evidence_sources = []

    for line in experience_lines:
        if isinstance(line, str) and line.strip():
            evidence_sources.append({
                "source": "experience",
                "text": line.strip()
            })

    if isinstance(summary, str) and summary.strip():
        evidence_sources.append({
            "source": "summary",
            "text": summary.strip()
        })

    detected_years = []

    for evidence in evidence_sources:
        years = extract_years_of_experience(
            evidence["text"]
        )

        for value in years:
            detected_years.append({
                "years": value,
                "source": evidence["source"],
                "evidence": evidence["text"]
            })

    # Years computed from the dates of the experience entries.
    computed_years = get_value(
        resume_data,
        "total_experience_years"
    )

    if isinstance(computed_years, (int, float)) and computed_years > 0:
        detected_years.append({
            "years": float(computed_years),
            "source": "employment_dates",
            "evidence": (
                "Calculated from the employment date ranges "
                "(overlaps counted once)."
            )
        })

    required_years = get_value(
        jd_analysis,
        "minimum_years_experience"
    )

    candidate_years = (
        max(item["years"] for item in detected_years)
        if detected_years
        else None
    )

    if required_years is None:
        status = "not_assessed"
        message = (
            "The job description does not specify "
            "a detectable minimum experience requirement."
        )

    elif candidate_years is None:
        status = "unknown"
        message = (
            "No years of experience could be stated or "
            "calculated from the resume."
        )

    elif candidate_years >= required_years:
        status = "meets_requirement"
        message = (
            "The resume's stated or date-derived experience "
            "meets the requirement."
        )

    else:
        status = "below_requirement"
        message = (
            "The stated or date-derived experience is below "
            "the job's minimum requirement."
        )

    return {
        "required_years": required_years,
        "detected_years": candidate_years,
        "status": status,
        "message": message,
        "evidence": detected_years
    }
