
from pydantic import BaseModel, Field
from typing import Optional


class EducationEntry(BaseModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[str] = None
    cgpa: Optional[str] = None
    details: Optional[str] = None


class ExperienceEntry(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_months: Optional[int] = None
    bullets: list[str] = Field(default_factory=list)
    raw: Optional[str] = None


class ProjectEntry(BaseModel):
    name: str
    description: Optional[str] = None
    technologies: list[str] = Field(default_factory=list)


class ResumeSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    location: Optional[str] = None

    skills: list[str] = Field(default_factory=list)
    # Items from the skills section that the taxonomy does not know.
    additional_skills: list[str] = Field(default_factory=list)

    education: list[EducationEntry] = Field(
        default_factory=list
    )

    experience: list[str] = Field(
        default_factory=list
    )

    # Structured view of `experience` (which stays a flat list of lines
    # for backward compatibility) plus the total computed from dates.
    experience_entries: list[ExperienceEntry] = Field(
        default_factory=list
    )
    total_experience_years: Optional[float] = None

    projects: list[ProjectEntry] = Field(
        default_factory=list
    )

    certifications: list[str] = Field(
        default_factory=list
    )

    achievements: list[str] = Field(
        default_factory=list
    )

    summary: Optional[str] = None

    raw_text: str
