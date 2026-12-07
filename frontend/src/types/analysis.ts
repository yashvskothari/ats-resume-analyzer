export interface EducationEntry {
  institution?: string | null;
  degree?: string | null;
  graduation_year?: string | null;
  cgpa?: string | null;
  details?: string | null;
}

export interface ProjectEntry {
  name: string;
  description?: string | null;
  technologies: string[];
}

export interface ExperienceEntry {
  title?: string | null;
  company?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  duration_months?: number | null;
  bullets: string[];
  raw?: string | null;
}

export interface ResumeData {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  linkedin?: string | null;
  github?: string | null;
  location?: string | null;
  additional_skills?: string[];
  total_experience_years?: number | null;
  experience_entries?: ExperienceEntry[];
  skills: string[];
  education: EducationEntry[];
  experience: string[];
  projects: ProjectEntry[];
  certifications: string[];
  achievements: string[];
  summary?: string | null;
}

export interface JobAnalysis {
  required_skills: string[];
  preferred_skills: string[];
  all_skills: string[];
  inferred_required_skills?: string[];
  minimum_years_experience: number | null;
  education_requirements: string[];
  responsibilities: string[];
  total_detected_skills: number;
}

export interface SkillGroupMatch {
  matched: { skill: string; evidence: string[] }[];
  missing: string[];
  total: number;
  matched_count: number;
  coverage_percentage: number;
}

export interface SkillMatching {
  required_skills: SkillGroupMatch;
  preferred_skills: SkillGroupMatch;
  candidate_skills_found: { skill: string; sources: string[] }[];
  total_candidate_skills_found: number;
}

export interface ExperienceMatching {
  required_years: number | null;
  detected_years: number | null;
  status: "not_assessed" | "unknown" | "meets_requirement" | "below_requirement";
  message: string;
}

export interface ScoreComponent {
  score: number;
  weight: number;
  weighted_contribution: number;
}

export interface AtsScore {
  ats_score: number;
  score_type: "complete" | "provisional";
  available_weight: number;
  components: Record<string, ScoreComponent>;
  excluded_components: string[];
}

export interface Recommendation {
  category: string;
  priority: "high" | "medium" | "low";
  title: string;
  message: string;
  action: string;
}

export interface Recommendations {
  total_recommendations: number;
  high_priority_count: number;
  medium_priority_count: number;
  low_priority_count: number;
  recommendations: Recommendation[];
}

/** One job-description line and the resume line that best supports it. */
export interface SemanticAlignment {
  requirement: string;
  best_match: string;
  /** Raw cosine similarity (0-1). */
  similarity: number;
  /** Calibrated 0-100 score for this requirement. */
  score: number;
}

export interface SemanticAnalysis {
  backend: "tfidf" | "transformer";
  semantic_score: number;
  mean_best_similarity: number;
  tfidf_document_similarity: number | null;
  best_aligned: SemanticAlignment[];
  weakest_aligned: SemanticAlignment[];
  lines_compared: { job: number; resume: number };
}

export interface KeywordAnalysis {
  phrases: string[];
  matched: string[];
  missing: string[];
  coverage_percentage: number;
}

export interface AnalysisData {
  resume: ResumeData & { raw_text?: string };
  job_analysis: JobAnalysis;
  skill_matching: SkillMatching;
  experience_matching: ExperienceMatching;
  score: AtsScore;
  recommendations: Recommendations;
  /** null when the resume or job description had no usable text. */
  semantic_analysis?: SemanticAnalysis | null;
  keyword_analysis?: KeywordAnalysis | null;
}

/** Row shown in lists (dashboard, history). */
export interface HistorySummary {
  id: string;
  filename: string;
  jobTitle: string;
  createdAt: string;
  score: number;
}

/** A full saved analysis. */
export interface HistoryEntry extends HistorySummary {
  data: AnalysisData;
  /** Needed for the side-by-side view; absent on entries saved by older versions. */
  jobDescription?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarData?: string | null;
}
