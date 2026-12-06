import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";
import { stubAiEngine } from "./helpers";

afterEach(() => vi.unstubAllGlobals());

describe("misc routes", () => {
  it("GET / responds", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
  });

  it("health reports the AI engine state", async () => {
    stubAiEngine(200, { success: true });
    const up = await request(app).get("/api/health");
    expect(up.body.data.aiEngine).toBe("healthy");

    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    const down = await request(app).get("/api/health");
    expect(down.body.data.aiEngine).toBe("unreachable");
  });

  it("validates /job/analyze input", async () => {
    const res = await request(app).post("/api/v1/job/analyze").send({});
    expect(res.status).toBe(400);
  });

  it("validates /match input", async () => {
    const res = await request(app).post("/api/v1/match").send({ jobDescription: "x" });
    expect(res.status).toBe(400);
  });
});
