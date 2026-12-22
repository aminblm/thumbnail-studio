import { describe, expect, it, vi } from "vitest";
import {
  AniBgError,
  generateBackground,
  getGeneration,
  mapJob,
  mapScene,
  randomBackground,
  searchBackgrounds,
  searchUrl,
} from "./client";

const sceneJson = {
  id: "bg-451",
  title: "Classroom at golden hour",
  place: "classroom",
  times: ["day", "sunset", "night"],
  hero: "sunset",
  page: "https://anibg.com/backgrounds/classroom/golden-hour-empty-classroom/",
  image: {
    time: "night",
    url: "https://anibg.com/i/s/bg-451/night-1920.jpg",
    width: 1920,
    height: 1080,
    format: "jpg",
    alt: "Empty classroom at night under fluorescent lights",
  },
  images: [
    { time: "day", url: "https://anibg.com/i/s/bg-451/day-1920.jpg" },
    { time: "sunset", url: "https://anibg.com/i/s/bg-451/sunset-1920.jpg" },
    { time: "night", url: "https://anibg.com/i/s/bg-451/night-1920.jpg" },
  ],
};

const jobJson = {
  id: "3f9a2c51e0b84d7f9c1a6b2e4d8f0a17",
  status: "done",
  mode: "text",
  prompt: "empty school rooftop, chain-link fence, water tank",
  time: "sunset",
  aspect: "16:9",
  quality: "2k",
  credits: 1,
  url: "https://anibg.com/api/v1/jobs/3f9a2c51e0b84d7f9c1a6b2e4d8f0a17",
  image: {
    url: "https://anibg.com/g/8d1e",
    download: "https://anibg.com/g/8d1e?download",
    width: 2048,
    height: 1152,
    format: "png",
  },
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("searchUrl", () => {
  it("builds the documented search URL with the query, time and limit", () => {
    expect(searchUrl({ q: "night classroom", time: "night", limit: 24 })).toBe(
      "https://anibg.com/api/v1/search?q=night+classroom&time=night&limit=24",
    );
  });

  it("defaults the limit and omits optional filters", () => {
    expect(searchUrl({ q: "shrine" })).toBe("https://anibg.com/api/v1/search?q=shrine&limit=24");
  });

  it("passes the offset for paging", () => {
    expect(searchUrl({ q: "shrine", offset: 24 })).toBe(
      "https://anibg.com/api/v1/search?q=shrine&limit=24&offset=24",
    );
  });
});

describe("mapScene", () => {
  it("keeps the scene identity and every time variant with its URL", () => {
    const scene = mapScene(sceneJson);
    expect(scene).toEqual({
      id: "bg-451",
      title: "Classroom at golden hour",
      place: "classroom",
      times: ["day", "sunset", "night"],
      hero: "sunset",
      page: "https://anibg.com/backgrounds/classroom/golden-hour-empty-classroom/",
      alt: "Empty classroom at night under fluorescent lights",
      images: [
        { time: "day", url: "https://anibg.com/i/s/bg-451/day-1920.jpg" },
        { time: "sunset", url: "https://anibg.com/i/s/bg-451/sunset-1920.jpg" },
        { time: "night", url: "https://anibg.com/i/s/bg-451/night-1920.jpg" },
      ],
    });
  });

  it("rejects a result that has no picture", () => {
    expect(() => mapScene({ id: "bg-1", title: "x", images: [] })).toThrow(AniBgError);
  });
});

describe("searchBackgrounds", () => {
  it("requests the built URL and maps the results", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ total: 1, results: [sceneJson] }));
    const result = await searchBackgrounds({ q: "classroom" }, fetchFn);
    expect(fetchFn).toHaveBeenCalledWith("https://anibg.com/api/v1/search?q=classroom&limit=24");
    expect(result.total).toBe(1);
    expect(result.scenes[0]?.id).toBe("bg-451");
  });

  it("turns a 429 into an AniBgError carrying the retry-after seconds", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ error: "rate_limited", message: "Too many requests" }, 429, { "retry-after": "12" }),
    );
    const error = await searchBackgrounds({ q: "x" }, fetchFn).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AniBgError);
    expect((error as AniBgError).code).toBe("rate_limited");
    expect((error as AniBgError).message).toBe("Too many requests");
    expect((error as AniBgError).retryAfterSeconds).toBe(12);
  });

  it("still gives a usable error when the body is not JSON", async () => {
    const fetchFn = vi.fn(async () => new Response("<html>oops</html>", { status: 500 }));
    const error = await searchBackgrounds({ q: "x" }, fetchFn).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AniBgError);
    expect((error as AniBgError).code).toBe("http_500");
  });
});

describe("randomBackground", () => {
  it("asks for a random scene, optionally at a time, and maps it", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ scene: sceneJson }));
    const scene = await randomBackground("night", fetchFn);
    expect(fetchFn).toHaveBeenCalledWith("https://anibg.com/api/v1/random?time=night");
    expect(scene.id).toBe("bg-451");
  });

  it("propagates API errors", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: "busy", message: "Try later" }, 429));
    const error = await randomBackground(undefined, fetchFn).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AniBgError);
    expect((error as AniBgError).message).toBe("Try later");
  });
});

describe("generateBackground", () => {
  it("posts the prompt, time and quality with the bearer key", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ job: jobJson, credits: { paid: 24, free: 0, total: 24 } }));
    const result = await generateBackground(
      "anibg_key",
      { prompt: "rooftop", time: "sunset", quality: "2k" },
      fetchFn,
    );
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://anibg.com/api/v1/generate");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer anibg_key");
    expect(JSON.parse(String(init.body))).toEqual({ prompt: "rooftop", time: "sunset", quality: "2k", wait: 60 });
    expect(result.job.status).toBe("done");
    expect(result.job.image?.url).toBe("https://anibg.com/g/8d1e");
    expect(result.credits?.paid).toBe(24);
  });

  it("surfaces the documented no-credits error with its buy link", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse(
        { error: "no_credits", message: "No credits left", buy: "https://anibg.com/pricing/" },
        402,
      ),
    );
    const error = await generateBackground("k", { prompt: "x", time: "day", quality: "2k" }, fetchFn).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(AniBgError);
    expect((error as AniBgError).code).toBe("no_credits");
    expect((error as AniBgError).buyUrl).toBe("https://anibg.com/pricing/");
  });

  it("surfaces an unauthorized key", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: "unauthorized", message: "Invalid key" }, 401));
    const error = await generateBackground("k", { prompt: "x", time: "day", quality: "2k" }, fetchFn).catch(
      (e: unknown) => e,
    );
    expect((error as AniBgError).code).toBe("unauthorized");
  });
});

describe("getGeneration", () => {
  it("polls the job URL with the wait parameter", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ job: jobJson }));
    const job = await getGeneration("anibg_key", jobJson.id, 30, fetchFn);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://anibg.com/api/v1/jobs/${jobJson.id}?wait=30`);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer anibg_key");
    expect(job.status).toBe("done");
  });

  it("maps a failed job with its reason", () => {
    const job = mapJob({ ...jobJson, status: "failed", image: undefined, error: "Prompt contains people" });
    expect(job.status).toBe("failed");
    expect(job.error).toBe("Prompt contains people");
    expect(job.image).toBeUndefined();
  });
});
