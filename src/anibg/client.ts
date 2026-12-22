import type { PaintTime, Quality, Scene, TimeOfDay } from "../domain/types";

const API_BASE = "https://anibg.com/api/v1";

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export class AniBgError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly buyUrl?: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "AniBgError";
  }
}

export interface SearchParams {
  q: string;
  time?: TimeOfDay;
  limit?: number;
  offset?: number;
}

export function searchUrl(params: SearchParams): string {
  const url = new URL(`${API_BASE}/search`);
  const q = params.q.trim();
  if (q) url.searchParams.set("q", q);
  if (params.time) url.searchParams.set("time", params.time);
  url.searchParams.set("limit", String(params.limit ?? 24));
  if (params.offset) url.searchParams.set("offset", String(params.offset));
  return url.toString();
}

interface RawScene {
  id?: unknown;
  title?: unknown;
  place?: unknown;
  times?: unknown;
  hero?: unknown;
  page?: unknown;
  image?: { alt?: unknown };
  images?: Array<{ time?: unknown; url?: unknown }>;
}

function isTime(value: unknown): value is TimeOfDay {
  return value === "day" || value === "sunset" || value === "night";
}

export function mapScene(raw: RawScene): Scene {
  const images = (raw.images ?? []).flatMap((image) =>
    isTime(image.time) && typeof image.url === "string" ? [{ time: image.time, url: image.url }] : [],
  );
  if (typeof raw.id !== "string" || images.length === 0) {
    throw new AniBgError("bad_response", "AniBG returned a scene without a picture");
  }
  const hero = isTime(raw.hero) ? raw.hero : images[0]!.time;
  return {
    id: raw.id,
    title: typeof raw.title === "string" ? raw.title : raw.id,
    place: typeof raw.place === "string" ? raw.place : "",
    times: Array.isArray(raw.times) ? raw.times.filter(isTime) : images.map((image) => image.time),
    hero,
    page: typeof raw.page === "string" ? raw.page : "",
    alt: typeof raw.image?.alt === "string" ? raw.image.alt : "",
    images,
  };
}

interface ApiErrorBody {
  error?: unknown;
  message?: unknown;
  buy?: unknown;
}

async function toError(response: Response): Promise<AniBgError> {
  let body: ApiErrorBody = {};
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    // Non-JSON error bodies (a proxy page, an empty 500) still become a usable error.
  }
  const code = typeof body.error === "string" ? body.error : `http_${response.status}`;
  const message =
    typeof body.message === "string" ? body.message : `AniBG request failed with status ${response.status}`;
  const buyUrl = typeof body.buy === "string" ? body.buy : undefined;
  const retryAfter = Number(response.headers.get("retry-after"));
  return new AniBgError(code, message, buyUrl, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
}

export interface SearchResult {
  scenes: Scene[];
  total: number;
}

export async function searchBackgrounds(params: SearchParams, fetchFn: FetchFn = fetch): Promise<SearchResult> {
  const response = await fetchFn(searchUrl(params));
  if (!response.ok) throw await toError(response);
  const body = (await response.json()) as { results?: RawScene[]; total?: number };
  const scenes = (body.results ?? []).map(mapScene);
  return { scenes, total: typeof body.total === "number" ? body.total : scenes.length };
}

export async function randomBackground(time?: TimeOfDay, fetchFn: FetchFn = fetch): Promise<Scene> {
  const url = new URL(`${API_BASE}/random`);
  if (time) url.searchParams.set("time", time);
  const response = await fetchFn(url.toString());
  if (!response.ok) throw await toError(response);
  const body = (await response.json()) as { scene?: RawScene };
  return mapScene(body.scene ?? {});
}

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface GenerationJob {
  id: string;
  status: JobStatus;
  prompt: string;
  image?: { url: string; download?: string; width: number; height: number; format: string };
  error?: string;
}

export interface Credits {
  paid: number;
  free: number;
  total: number;
}

interface RawJob {
  id?: unknown;
  status?: unknown;
  prompt?: unknown;
  image?: { url?: unknown; download?: unknown; width?: unknown; height?: unknown; format?: unknown };
  error?: unknown;
}

const JOB_STATUSES = new Set<JobStatus>(["queued", "running", "done", "failed"]);

export function mapJob(raw: RawJob): GenerationJob {
  const status = JOB_STATUSES.has(raw.status as JobStatus) ? (raw.status as JobStatus) : "failed";
  const image =
    raw.image && typeof raw.image.url === "string"
      ? {
          url: raw.image.url,
          download: typeof raw.image.download === "string" ? raw.image.download : undefined,
          width: typeof raw.image.width === "number" ? raw.image.width : 0,
          height: typeof raw.image.height === "number" ? raw.image.height : 0,
          format: typeof raw.image.format === "string" ? raw.image.format : "png",
        }
      : undefined;
  return {
    id: typeof raw.id === "string" ? raw.id : "",
    status,
    prompt: typeof raw.prompt === "string" ? raw.prompt : "",
    image,
    error: typeof raw.error === "string" ? raw.error : undefined,
  };
}

function authHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` };
}

export interface GenerateInput {
  prompt: string;
  time: PaintTime;
  quality: Quality;
}

export interface GenerateResult {
  job: GenerationJob;
  credits?: Credits;
}

export async function generateBackground(
  apiKey: string,
  input: GenerateInput,
  fetchFn: FetchFn = fetch,
): Promise<GenerateResult> {
  const response = await fetchFn(`${API_BASE}/generate`, {
    method: "POST",
    headers: { ...authHeaders(apiKey), "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: input.prompt, time: input.time, quality: input.quality, wait: 60 }),
  });
  if (!response.ok) throw await toError(response);
  const body = (await response.json()) as { job?: RawJob; credits?: Credits };
  return {
    job: mapJob(body.job ?? {}),
    credits: body.credits,
  };
}

export async function getGeneration(
  apiKey: string,
  jobId: string,
  waitSeconds = 30,
  fetchFn: FetchFn = fetch,
): Promise<GenerationJob> {
  const response = await fetchFn(`${API_BASE}/jobs/${jobId}?wait=${waitSeconds}`, {
    headers: authHeaders(apiKey),
  });
  if (!response.ok) throw await toError(response);
  const body = (await response.json()) as { job?: RawJob };
  return mapJob(body.job ?? {});
}

/** User-facing text for anything a request can throw. */
export function errorMessage(cause: unknown): string {
  if (cause instanceof AniBgError) {
    return cause.retryAfterSeconds
      ? `${cause.message} Try again in ${cause.retryAfterSeconds}s.`
      : cause.message;
  }
  return "Could not reach AniBG. Check your connection.";
}
