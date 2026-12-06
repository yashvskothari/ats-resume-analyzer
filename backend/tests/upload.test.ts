import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";
import { DOCX_BYTES, PDF_BYTES, stubAiEngine } from "./helpers";

const JD = "We need a React developer with 2+ years of experience.";

afterEach(() => vi.unstubAllGlobals());

describe("POST /api/v1/analyze (upload validation)", () => {
  it("accepts a PDF", async () => {
    stubAiEngine();
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", PDF_BYTES, { filename: "resume.pdf", contentType: "application/pdf" });
    expect(res.status).toBe(200);
    expect(res.body.data.score.ats_score).toBe(71.5);
  });

  it("accepts a DOCX with the proper MIME type", async () => {
    stubAiEngine();
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", DOCX_BYTES, {
        filename: "resume.docx",
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
    expect(res.status).toBe(200);
  });

  it.each(["application/octet-stream", "application/zip", "application/x-zip-compressed"])(
    "accepts a DOCX sent as %s",
    async (contentType) => {
      stubAiEngine();
      const res = await request(app)
        .post("/api/v1/analyze")
        .field("jobDescription", JD)
        .attach("file", DOCX_BYTES, { filename: "resume.docx", contentType });
      expect(res.status).toBe(200);
    }
  );

  it("rejects a PDF renamed to .docx (signature mismatch)", async () => {
    stubAiEngine();
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", PDF_BYTES, { filename: "resume.docx", contentType: "application/octet-stream" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/does not match/i);
  });

  it("rejects other extensions", async () => {
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", Buffer.from("hello"), { filename: "resume.txt", contentType: "text/plain" });
    expect(res.status).toBe(400);
  });

  it("rejects files over 10 MB", async () => {
    const big = Buffer.concat([PDF_BYTES, Buffer.alloc(10 * 1024 * 1024 + 1)]);
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", big, { filename: "big.pdf", contentType: "application/pdf" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/10 MB/);
  });

  it("requires a job description and a file", async () => {
    const noJd = await request(app)
      .post("/api/v1/analyze")
      .attach("file", PDF_BYTES, { filename: "resume.pdf", contentType: "application/pdf" });
    expect(noJd.status).toBe(400);

    const noFile = await request(app).post("/api/v1/analyze").field("jobDescription", JD);
    expect(noFile.status).toBe(400);
  });

  it("returns 503 when the AI engine is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", PDF_BYTES, { filename: "resume.pdf", contentType: "application/pdf" });
    expect(res.status).toBe(503);
  });

  it("passes AI engine client errors through", async () => {
    stubAiEngine(422, { detail: "No readable text found." });
    const res = await request(app)
      .post("/api/v1/analyze")
      .field("jobDescription", JD)
      .attach("file", PDF_BYTES, { filename: "resume.pdf", contentType: "application/pdf" });
    expect(res.status).toBe(422);
    expect(res.body.message).toBe("No readable text found.");
  });
});
