import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";
import { MemoryStore } from "../src/store/memory.store";
import { setStore } from "../src/store";
import { PDF_BYTES, stubAiEngine } from "./helpers";

const creds = { email: "Ada@Example.com", password: "correct-horse-1", name: "Ada" };

beforeEach(() => setStore(new MemoryStore()));
afterEach(() => vi.unstubAllGlobals());

async function signUp() {
  const res = await request(app).post("/api/v1/auth/register").send(creds);
  return res.body.data.token as string;
}

const analyze = (token?: string) => {
  const req = request(app).post("/api/v1/analyze");
  if (token) req.set("Authorization", `Bearer ${token}`);
  return req
    .field("jobDescription", "Senior React Engineer\nNeeds React.")
    .attach("file", PDF_BYTES, { filename: "resume.pdf", contentType: "application/pdf" });
};

describe("auth", () => {
  it("registers, normalises the email and never returns the hash", async () => {
    const res = await request(app).post("/api/v1/auth/register").send(creds);
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe("ada@example.com");
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect(res.body.data.token).toBeTruthy();
  });

  it("rejects duplicates, bad emails and short passwords", async () => {
    await signUp();
    expect((await request(app).post("/api/v1/auth/register").send(creds)).status).toBe(409);
    expect((await request(app).post("/api/v1/auth/register").send({ ...creds, email: "nope" })).status).toBe(400);
    expect((await request(app).post("/api/v1/auth/register").send({ ...creds, email: "b@b.io", password: "short" })).status).toBe(400);
  });

  it("logs in with the right password only", async () => {
    await signUp();
    const ok = await request(app).post("/api/v1/auth/login").send({ email: "ada@example.com", password: creds.password });
    expect(ok.status).toBe(200);
    const bad = await request(app).post("/api/v1/auth/login").send({ email: "ada@example.com", password: "wrong-password" });
    expect(bad.status).toBe(401);
    const unknown = await request(app).post("/api/v1/auth/login").send({ email: "who@example.com", password: "whatever-1" });
    expect(unknown.status).toBe(401);
    expect(unknown.body.message).toBe(bad.body.message);
  });

  it("GET /me needs a valid token", async () => {
    const token = await signUp();
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/v1/auth/me").set("Authorization", "Bearer garbage")).status).toBe(401);
    const me = await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.name).toBe("Ada");
  });
});

describe("per-user analysis history", () => {
  it("does not save anonymous analyses", async () => {
    stubAiEngine();
    const res = await analyze();
    expect(res.status).toBe(200);
    expect(res.body.analysisId).toBeNull();
  });

  it("saves, lists, reads and deletes analyses for the signed-in user", async () => {
    const token = await signUp();
    const auth = { Authorization: `Bearer ${token}` };
    stubAiEngine();

    const created = await analyze(token);
    expect(created.status).toBe(200);
    const id = created.body.analysisId as string;
    expect(id).toBeTruthy();

    const list = await request(app).get("/api/v1/analyses").set(auth);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({ id, filename: "resume.pdf", jobTitle: "Senior React Engineer", score: 71.5 });
    expect(list.body.data[0].data).toBeUndefined();

    const one = await request(app).get(`/api/v1/analyses/${id}`).set(auth);
    expect(one.status).toBe(200);
    expect(one.body.data.data.score.ats_score).toBe(71.5);
    expect(one.body.data.jobDescription).toMatch(/React/);

    expect((await request(app).delete(`/api/v1/analyses/${id}`).set(auth)).status).toBe(200);
    expect((await request(app).get(`/api/v1/analyses/${id}`).set(auth)).status).toBe(404);
  });

  it("keeps one user's history private from another", async () => {
    const tokenA = await signUp();
    stubAiEngine();
    const { body } = await analyze(tokenA);

    const other = await request(app).post("/api/v1/auth/register").send({ email: "bob@example.com", password: "another-pass-1" });
    const auth = { Authorization: `Bearer ${other.body.data.token}` };

    expect((await request(app).get("/api/v1/analyses").set(auth)).body.data).toHaveLength(0);
    expect((await request(app).get(`/api/v1/analyses/${body.analysisId}`).set(auth)).status).toBe(404);
    expect((await request(app).delete(`/api/v1/analyses/${body.analysisId}`).set(auth)).status).toBe(404);
  });

  it("clears all of a user's analyses", async () => {
    const token = await signUp();
    stubAiEngine();
    await analyze(token);
    await analyze(token);
    const res = await request(app).delete("/api/v1/analyses").set("Authorization", `Bearer ${token}`);
    expect(res.body.data.deleted).toBe(2);
  });

  it("requires auth for history routes", async () => {
    expect((await request(app).get("/api/v1/analyses")).status).toBe(401);
  });

  it("still returns the analysis when saving fails", async () => {
    const token = await signUp();
    const broken = new MemoryStore();
    broken.createAnalysis = async () => { throw new Error("db down"); };
    broken.findUserById = async () => null;
    setStore(broken);
    stubAiEngine();
    const res = await analyze(token);
    expect(res.status).toBe(200);
    expect(res.body.analysisId).toBeNull();
    expect(res.body.data.score.ats_score).toBe(71.5);
  });
});
