import { vi } from "vitest";

export const fakeAnalysis = {
  resume: { name: "Test User", skills: ["React"], raw_text: "React developer" },
  job_analysis: {},
  skill_matching: {},
  experience_matching: {},
  score: { ats_score: 71.5, components: {} },
  recommendations: { recommendations: [] },
};

/** Replace global fetch (used for the AI engine) with a canned response. */
export function stubAiEngine(status = 200, body: unknown = { success: true, filename: "r.pdf", data: fakeAnalysis }) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export const PDF_BYTES = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n");
// "PK\x03\x04" is the ZIP header every DOCX starts with.
export const DOCX_BYTES = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("word/document.xml")]);
