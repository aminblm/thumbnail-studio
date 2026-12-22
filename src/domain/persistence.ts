import type { Background, Project, TextLayer } from "./types";

export const PROJECT_STORAGE_KEY = "thumbnail-studio:project:v1";
export const API_KEY_STORAGE_KEY = "anibg:api-key";

const SCHEMA_VERSION = 1;

interface StoredProject {
  version: number;
  background: Background | null;
  layers: TextLayer[];
}

type KeyValueReader = { getItem(key: string): string | null };
type KeyValueWriter = { setItem(key: string, value: string): void };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTime(value: unknown): boolean {
  return value === "day" || value === "sunset" || value === "night";
}

function isBackground(value: unknown): value is Background {
  if (!isRecord(value) || typeof value.url !== "string") return false;
  if (value.kind === "library") {
    return typeof value.sceneId === "string" && typeof value.title === "string" && isTime(value.time);
  }
  if (value.kind === "painted") {
    return typeof value.jobId === "string" && typeof value.prompt === "string";
  }
  return false;
}

function isLayer(value: unknown): value is TextLayer {
  if (!isRecord(value)) return false;
  const strings = ["id", "text", "fontFamily", "color", "strokeColor", "align"] as const;
  const numbers = ["x", "y", "fontSize", "strokeWidth"] as const;
  const booleans = ["shadow", "bold", "italic"] as const;
  return (
    strings.every((key) => typeof value[key] === "string") &&
    numbers.every((key) => typeof value[key] === "number" && Number.isFinite(value[key])) &&
    booleans.every((key) => typeof value[key] === "boolean")
  );
}

export function serializeProject(project: Project): string {
  const stored: StoredProject = {
    version: SCHEMA_VERSION,
    background: project.background,
    layers: project.layers,
  };
  return JSON.stringify(stored);
}

export function parseProject(raw: string | null): Project | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== SCHEMA_VERSION) return null;
    const background = data.background ?? null;
    if (background !== null && !isBackground(background)) return null;
    if (!Array.isArray(data.layers) || !data.layers.every(isLayer)) return null;
    return { background, layers: data.layers };
  } catch {
    return null;
  }
}

export function loadApiKey(storage: KeyValueReader): string {
  return storage.getItem(API_KEY_STORAGE_KEY) ?? "";
}

export function saveApiKey(storage: KeyValueWriter, key: string): void {
  storage.setItem(API_KEY_STORAGE_KEY, key.trim());
}
