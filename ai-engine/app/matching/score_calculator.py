
def calculate_ats_score(
    skill_matching,
    experience_matching,
    project_score=None,
    education_score=None,
    keyword_score=None,
    semantic_score=None
):
    """
    Calculate a deterministic, weighted ATS score.

    Only available components contribute to the score.
    Unimplemented components are excluded rather than
    automatically treated as zero.

    Optional scores must be between 0 and 100.
    """

    weights = {
        "technical_skills": 35,
        "experience": 20,
        "projects": 15,
        "education": 10,
        "certifications_keywords": 10,
        "semantic_similarity": 10
    }

    components = {}

    # 1. Technical skills score
    required_data = (
        skill_matching.get("required_skills", {})
        if skill_matching else {}
    )

    required_total = required_data.get("total", 0)

    if required_total > 0:
        components["technical_skills"] = {
            "score": required_data.get(
                "coverage_percentage", 0
            ),
            "weight": weights["technical_skills"]
        }

    # 2. Experience score
    if experience_matching:
        required_years = experience_matching.get(
            "required_years"
        )

        detected_years = experience_matching.get(
            "detected_years"
        )

        if required_years is not None:
            if experience_matching.get("status") == "meets_requirement":
                experience_value = 100

            elif (
                experience_matching.get("status")
                == "below_requirement"
                and detected_years is not None
                and required_years > 0
            ):
                experience_value = min(
                    (detected_years / required_years) * 100,
                    100
                )

            elif (
                experience_matching.get("status")
                == "meets_requirement"
                and required_years == 0
            ):
                experience_value = 100

            else:
                experience_value = None

            if experience_value is not None:
                components["experience"] = {
                    "score": round(experience_value, 2),
                    "weight": weights["experience"]
                }

    # 3. Optional components (to be implemented next)
    optional_components = {
        "projects": project_score,
        "education": education_score,
        "certifications_keywords": keyword_score,
        "semantic_similarity": semantic_score
    }

    for name, score in optional_components.items():
        if score is not None:
            if not isinstance(score, (int, float)):
                raise ValueError(
                    f"{name} score must be numeric."
                )

            if not 0 <= score <= 100:
                raise ValueError(
                    f"{name} score must be between 0 and 100."
                )

            components[name] = {
                "score": round(float(score), 2),
                "weight": weights[name]
            }

    if not components:
        raise ValueError(
            "No matching components are available to calculate a score."
        )

    # Calculate a normalized weighted score.
    available_weight = sum(
        item["weight"]
        for item in components.values()
    )

    weighted_total = sum(
        item["score"] * item["weight"]
        for item in components.values()
    )

    final_score = round(
        weighted_total / available_weight,
        2
    )

    # Add individual weighted contributions.
    for item in components.values():
        item["weighted_contribution"] = round(
            item["score"] * item["weight"] / available_weight,
            2
        )

    all_components_available = (
        len(components) == len(weights)
    )

    return {
        "ats_score": final_score,
        "score_type": (
            "complete"
            if all_components_available
            else "provisional"
        ),
        "available_weight": available_weight,
        "components": components,
        "excluded_components": [
            name
            for name in weights
            if name not in components
        ]
    }
