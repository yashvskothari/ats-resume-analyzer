
def generate_recommendations(
    skill_matching,
    experience_matching,
    resume_data=None,
    jd_analysis=None
):
    """
    Generate evidence-based resume improvement recommendations.

    Recommendations are based on detected gaps. They do not
    assume that a candidate possesses skills absent from the resume.
    """

    recommendations = []

    def add_recommendation(
        category,
        priority,
        title,
        message,
        action
    ):
        recommendations.append({
            "category": category,
            "priority": priority,
            "title": title,
            "message": message,
            "action": action
        })

    # -------------------------------------------------
    # 1. Required skill recommendations
    # -------------------------------------------------

    required_data = (
        skill_matching.get("required_skills", {})
        if skill_matching else {}
    )

    missing_required = required_data.get(
        "missing",
        []
    )

    for skill in missing_required:
        add_recommendation(
            category="technical_skills",
            priority="high",
            title=f"Address the {skill} requirement",
            message=(
                f"The job description mentions {skill}, "
                "but the resume parser did not find evidence "
                "of this skill."
            ),
            action=(
                f"If you have practical experience with {skill}, "
                "include it in your skills section and demonstrate "
                "it through relevant projects or work experience. "
                "Otherwise, consider learning it."
            )
        )

    # -------------------------------------------------
    # 2. Preferred skill recommendations
    # -------------------------------------------------

    preferred_data = (
        skill_matching.get("preferred_skills", {})
        if skill_matching else {}
    )

    missing_preferred = preferred_data.get(
        "missing",
        []
    )

    for skill in missing_preferred:
        add_recommendation(
            category="preferred_skills",
            priority="medium",
            title=f"Consider developing {skill}",
            message=(
                f"{skill} is listed as a preferred skill "
                "in the job description but was not detected "
                "in the resume."
            ),
            action=(
                f"If relevant to your career goals, consider "
                f"learning {skill} and building a practical "
                "example before adding it to your resume."
            )
        )

    # -------------------------------------------------
    # 3. Experience recommendations
    # -------------------------------------------------

    if experience_matching:
        status = experience_matching.get("status")
        required_years = experience_matching.get(
            "required_years"
        )

        detected_years = experience_matching.get(
            "detected_years"
        )

        if status == "below_requirement":
            add_recommendation(
                category="experience",
                priority="high",
                title="Strengthen your experience evidence",
                message=(
                    f"The job requests {required_years} years "
                    f"of experience, while the resume explicitly "
                    f"mentions {detected_years} years."
                ),
                action=(
                    "If you have additional relevant professional, "
                    "internship, freelance, or project experience, "
                    "describe it accurately in the appropriate "
                    "resume section. Do not inflate your experience."
                )
            )

        elif status == "unknown":
            add_recommendation(
                category="experience",
                priority="medium",
                title="Clarify your experience",
                message=(
                    "The resume does not explicitly state "
                    "the total years of experience."
                ),
                action=(
                    "If applicable, make your employment or "
                    "internship dates clear and provide a concise "
                    "summary of your relevant experience."
                )
            )

    # -------------------------------------------------
    # 4. Project recommendations
    # -------------------------------------------------

    if resume_data is not None:
        projects = (
            resume_data.get("projects", [])
            if isinstance(resume_data, dict)
            else getattr(resume_data, "projects", [])
        ) or []

        if not projects:
            add_recommendation(
                category="projects",
                priority="medium",
                title="Add relevant project evidence",
                message=(
                    "No projects were detected in the parsed resume."
                ),
                action=(
                    "If you have completed relevant projects, "
                    "include their names, objectives, technologies, "
                    "and your individual contributions."
                )
            )

        else:
            projects_without_technologies = []

            for project in projects:
                technologies = (
                    project.get("technologies", [])
                    if isinstance(project, dict)
                    else getattr(project, "technologies", [])
                ) or []

                project_name = (
                    project.get("name", "Untitled project")
                    if isinstance(project, dict)
                    else getattr(project, "name", "Untitled project")
                )

                if not technologies:
                    projects_without_technologies.append(
                        project_name
                    )

            if projects_without_technologies:
                add_recommendation(
                    category="projects",
                    priority="low",
                    title="Make project technologies explicit",
                    message=(
                        "Some detected projects do not have "
                        "technologies listed."
                    ),
                    action=(
                        "For each relevant project, list the actual "
                        "languages, frameworks, databases, and tools "
                        "you used."
                    )
                )

    # -------------------------------------------------
    # 5. Resume summary recommendation
    # -------------------------------------------------

    if resume_data is not None:
        summary = (
            resume_data.get("summary")
            if isinstance(resume_data, dict)
            else getattr(resume_data, "summary", None)
        )

        if not summary or not summary.strip():
            add_recommendation(
                category="resume_content",
                priority="low",
                title="Add a professional summary",
                message=(
                    "No professional summary was detected "
                    "in the resume."
                ),
                action=(
                    "Consider adding a short, factual summary "
                    "highlighting your relevant experience, "
                    "technical strengths, and career focus."
                )
            )

    # -------------------------------------------------
    # 6. Sort by priority
    # -------------------------------------------------

    priority_order = {
        "high": 1,
        "medium": 2,
        "low": 3
    }

    recommendations.sort(
        key=lambda item: priority_order.get(
            item["priority"],
            4
        )
    )

    return {
        "total_recommendations": len(recommendations),
        "high_priority_count": sum(
            1 for item in recommendations
            if item["priority"] == "high"
        ),
        "medium_priority_count": sum(
            1 for item in recommendations
            if item["priority"] == "medium"
        ),
        "low_priority_count": sum(
            1 for item in recommendations
            if item["priority"] == "low"
        ),
        "recommendations": recommendations
    }
