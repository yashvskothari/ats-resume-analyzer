export type HighlightKind = "match" | "missing";

export interface Segment {
  text: string;
  kind: HighlightKind | null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

/**
 * Split `text` into segments, tagging occurrences of `matched` terms
 * ("match") and `missing` terms ("missing"). Matching is case-insensitive,
 * respects word boundaries (so "java" does not light up "javascript") and
 * tolerates a plural ending ("REST API" also finds "REST APIs").
 * A term that is in both lists counts as matched.
 */
export function buildSegments(text: string, matched: string[], missing: string[]): Segment[] {
  const kinds = new Map<string, HighlightKind>();
  for (const term of missing) {
    const key = term.trim().toLowerCase();
    if (key.length >= 2) kinds.set(key, "missing");
  }
  for (const term of matched) {
    const key = term.trim().toLowerCase();
    if (key.length >= 2) kinds.set(key, "match");
  }
  if (!text || kinds.size === 0) return [{ text, kind: null }];

  const terms = [...kinds.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(?<![A-Za-z0-9])(?:${terms.map(escapeRegex).join("|")})(?:es|s)?(?![A-Za-z0-9])`,
    "gi"
  );

  const segments: Segment[] = [];
  let last = 0;
  for (const found of text.matchAll(pattern)) {
    const start = found.index ?? 0;
    const lower = found[0].toLowerCase();
    const kind =
      kinds.get(lower) ?? kinds.get(lower.replace(/(?:es|s)$/, "")) ?? null;
    if (start > last) segments.push({ text: text.slice(last, start), kind: null });
    segments.push({ text: found[0], kind });
    last = start + found[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), kind: null });
  return segments;
}
