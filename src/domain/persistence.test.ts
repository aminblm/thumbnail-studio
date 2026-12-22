import { describe, expect, it } from "vitest";
import {
  API_KEY_STORAGE_KEY,
  loadApiKey,
  parseProject,
  saveApiKey,
  serializeProject,
} from "./persistence";
import type { Project, TextLayer } from "./types";

const layer: TextLayer = {
  id: "layer-1",
  text: "Big reveal",
  x: 640,
  y: 200,
  fontFamily: "Anton, sans-serif",
  fontSize: 96,
  color: "#ffe600",
  strokeColor: "#000000",
  strokeWidth: 8,
  shadow: true,
  bold: true,
  italic: false,
  align: "center",
};

const project: Project = {
  background: {
    kind: "library",
    sceneId: "bg-451",
    title: "Classroom at golden hour",
    time: "night",
    url: "https://anibg.com/i/s/bg-451/night-1920.jpg",
  },
  layers: [layer],
};

describe("project persistence", () => {
  it("round-trips a project", () => {
    expect(parseProject(serializeProject(project))).toEqual(project);
  });

  it("round-trips a painted background", () => {
    const painted: Project = {
      background: { kind: "painted", jobId: "job-1", prompt: "rooftop", url: "https://anibg.com/g/abc" },
      layers: [],
    };
    expect(parseProject(serializeProject(painted))).toEqual(painted);
  });

  it("returns null for nothing saved", () => {
    expect(parseProject(null)).toBeNull();
  });

  it("returns null for corrupt JSON", () => {
    expect(parseProject("{not json")).toBeNull();
  });

  it("returns null for a schema from another version", () => {
    expect(parseProject(JSON.stringify({ version: 99, background: null, layers: [] }))).toBeNull();
  });

  it("returns null when a layer is missing required fields", () => {
    const broken = JSON.parse(serializeProject(project)) as { layers: Array<Record<string, unknown>> };
    delete broken.layers[0]!.fontSize;
    expect(parseProject(JSON.stringify(broken))).toBeNull();
  });

  it("returns null when the background is malformed", () => {
    const broken = JSON.parse(serializeProject(project)) as { background: Record<string, unknown> };
    broken.background.url = 42;
    expect(parseProject(JSON.stringify(broken))).toBeNull();
  });
});

describe("api key storage", () => {
  it("saves and loads the key from the given storage", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    expect(loadApiKey(storage)).toBe("");
    saveApiKey(storage, "anibg_abc");
    expect(store.get(API_KEY_STORAGE_KEY)).toBe("anibg_abc");
    expect(loadApiKey(storage)).toBe("anibg_abc");
  });
});
