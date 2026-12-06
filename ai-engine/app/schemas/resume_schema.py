
from pydantic import BaseModel, Field
from typing import Optional


class EducationEntry(BaseModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    graduation_year: Optional[str] = None
    cgpa: Optional[str] = None
    details: Optional[str] = None


class ProjectEntry(BaseModel):
    name: str
    description: Optional[str] = None
    technologies: list[str] = Field(default_factory=list)


class ResumeSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None

    skills: list[str] = Field(default_factory=list)

    education: list[EducationEntry] = Field(
        default_factory=list
    )

    experience: list[str] = Field(
        default_factory=list
    )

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
