
import re

ACTION_VERBS = (
    "built", "developed", "designed", "created", "implemented", "engineered",
    "integrated", "deployed", "used", "using", "achieved", "improved",
    "reduced", "increased", "led", "managed", "automated", "optimized",
    "optimised", "wrote", "worked", "added", "analyzed", "analysed",
    "trained", "tested", "configured", "migrated", "launched", "delivered",
    "a ", "an ", "the ", "this ", "it ", "applied", "leveraged", "enabled",
)


def _looks_like_description(line):
    lower = line.lower()
    return (
        lower.startswith(ACTION_VERBS)
        or line.endswith((".", ";"))
        or len(line.split()) > 12
    )


def extract_projects(project_text: str):
    """
    Extract individual project entries from the projects section.

    Uses project headings and following description lines.
    """

    if not project_text:
        return []

    lines = [
        line.strip()
        for line in project_text.splitlines()
        if line.strip()
    ]

    projects = []
    current_project = None

    for line in lines:

        # Remove common bullet symbols
        cleaned = re.sub(r"^[•●▪*-]+\s*", "", line)

        # A non-bullet, short line is treated as a possible
        # new project heading.
        is_heading = (
            cleaned == line
            and not (current_project and _looks_like_description(cleaned))
            and len(cleaned) <= 100
            and not cleaned.lower().startswith(
                ("about:", "features:", "tech stack:", "outcome:")
            )
        )

        if is_heading:

            if current_project:
                projects.append(current_project)

            current_project = {
                "name": cleaned,
                "description": [],
                "technologies": []
            }

        elif current_project:

            lower_line = cleaned.lower()

            if lower_line.startswith(
                ("tech stack:", "technologies:", "tools:")
            ):
                current_project["technologies"].extend(
                    re.split(r"[,•|]", cleaned.split(":", 1)[-1])
                )

            elif lower_line.startswith(("about:", "outcome:")):
                current_project["description"].append(
                    cleaned.split(":", 1)[-1].strip()
                )

            else:
                current_project["description"].append(cleaned)

    if current_project:
        projects.append(current_project)

    # Normalize technologies and descriptions
    for project in projects:

        project["description"] = " ".join(
            project["description"]
        ).strip()

        project["technologies"] = sorted({
            item.strip()
            for item in project["technologies"]
            if item.strip()
        })

    return projects
