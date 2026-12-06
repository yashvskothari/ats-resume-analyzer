export type ScoreTone = "success" | "warning" | "danger";

export function scoreTone(score: number): ScoreTone {
  return score >= 75 ? "success" : score >= 50 ? "warning" : "danger";
}

export function scoreLabel(score: number): string {
  return score >= 75 ? "Strong Match" : score >= 50 ? "Good Match" : "Needs Improvement";
}
