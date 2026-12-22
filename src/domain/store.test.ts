import { describe, expect, it } from "vitest";
import {
  HISTORY_LIMIT,
  initialEditorState,
  reducer,
  type EditorState,
} from "./store";
import type { TextLayer } from "./types";

function makeLayer(id: string, text = "Hook"): TextLayer {
  return {
    id,
    text,
    x: 640,
    y: 360,
    fontFamily: "Inter, sans-serif",
    fontSize: 72,
    color: "#ffffff",
    strokeColor: "#000000",
    strokeWidth: 4,
    shadow: true,
    bold: true,
    italic: false,
    align: "center",
  };
}

function withLayers(...layers: TextLayer[]): EditorState {
  return layers.reduce(
    (state, layer) => reducer(state, { type: "addLayer", layer }),
    initialEditorState(),
  );
}

describe("addLayer", () => {
  it("puts the layer on top and selects it", () => {
    const state = reducer(initialEditorState(), { type: "addLayer", layer: makeLayer("a") });
    expect(state.project.layers.map((layer) => layer.id)).toEqual(["a"]);
    expect(state.selectedLayerId).toBe("a");
  });
});

describe("updateLayer", () => {
  it("changes the layer and undo restores the previous value", () => {
    const state = withLayers(makeLayer("a"));
    const updated = reducer(state, { type: "updateLayer", id: "a", patch: { text: "Big news" } });
    expect(updated.project.layers[0]?.text).toBe("Big news");
    expect(updated.past).toHaveLength(2);
    expect(reducer(updated, { type: "undo" }).project.layers[0]?.text).toBe("Hook");
  });

  it("coalesces transient updates into a single undo step", () => {
    let state = withLayers(makeLayer("a"));
    const historyAfterAdd = state.past.length;
    state = reducer(state, { type: "updateLayer", id: "a", patch: { x: 650 }, transient: true });
    state = reducer(state, { type: "updateLayer", id: "a", patch: { x: 700 }, transient: true });
    state = reducer(state, { type: "updateLayer", id: "a", patch: { x: 750 }, transient: true });
    expect(state.project.layers[0]?.x).toBe(750);
    expect(state.past).toHaveLength(historyAfterAdd + 1);
    expect(reducer(state, { type: "undo" }).project.layers[0]?.x).toBe(640);
  });

  it("starts a new undo step after the transient sequence ends", () => {
    let state = withLayers(makeLayer("a"));
    state = reducer(state, { type: "updateLayer", id: "a", patch: { x: 650 }, transient: true });
    state = reducer(state, { type: "endTransient" });
    state = reducer(state, { type: "updateLayer", id: "a", patch: { x: 660 } });
    expect(state.past).toHaveLength(3);
  });
});

describe("undo and redo", () => {
  it("walks back and forward through edits", () => {
    let state = withLayers(makeLayer("a"));
    state = reducer(state, { type: "updateLayer", id: "a", patch: { text: "one" } });
    state = reducer(state, { type: "updateLayer", id: "a", patch: { text: "two" } });
    const undone = reducer(state, { type: "undo" });
    expect(undone.project.layers[0]?.text).toBe("one");
    expect(reducer(undone, { type: "redo" }).project.layers[0]?.text).toBe("two");
  });

  it("drops the redo branch when a new edit lands", () => {
    let state = withLayers(makeLayer("a"));
    state = reducer(state, { type: "updateLayer", id: "a", patch: { text: "one" } });
    state = reducer(state, { type: "undo" });
    state = reducer(state, { type: "updateLayer", id: "a", patch: { text: "other" } });
    expect(state.future).toHaveLength(0);
    expect(reducer(state, { type: "redo" }).project.layers[0]?.text).toBe("other");
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const state = initialEditorState();
    expect(reducer(state, { type: "undo" })).toEqual(state);
    expect(reducer(state, { type: "redo" })).toEqual(state);
  });
});

describe("deleteLayer", () => {
  it("removes the layer and clears the selection", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    const deleted = reducer(state, { type: "deleteLayer", id: "b" });
    expect(deleted.project.layers.map((layer) => layer.id)).toEqual(["a"]);
    expect(deleted.selectedLayerId).toBeNull();
  });
});

describe("duplicateLayer", () => {
  it("inserts the copy right above the original and selects it", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    const duplicated = reducer(state, { type: "duplicateLayer", id: "a", newId: "a-copy" });
    expect(duplicated.project.layers.map((layer) => layer.id)).toEqual(["a", "a-copy", "b"]);
    expect(duplicated.selectedLayerId).toBe("a-copy");
  });
});

describe("moveLayer", () => {
  it("raises a layer towards the front", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    const moved = reducer(state, { type: "moveLayer", id: "a", direction: "up" });
    expect(moved.project.layers.map((layer) => layer.id)).toEqual(["b", "a"]);
  });

  it("lowers a layer towards the back", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    const moved = reducer(state, { type: "moveLayer", id: "b", direction: "down" });
    expect(moved.project.layers.map((layer) => layer.id)).toEqual(["b", "a"]);
  });

  it("does nothing at the ends", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    expect(reducer(state, { type: "moveLayer", id: "a", direction: "down" }).project).toEqual(state.project);
    expect(reducer(state, { type: "moveLayer", id: "b", direction: "up" }).project).toEqual(state.project);
  });
});

describe("selectLayer", () => {
  it("does not create an undo step", () => {
    const state = withLayers(makeLayer("a"), makeLayer("b"));
    const selected = reducer(state, { type: "selectLayer", id: "a" });
    expect(selected.selectedLayerId).toBe("a");
    expect(selected.past).toEqual(state.past);
  });
});

describe("setBackground", () => {
  it("replaces the background as an undoable edit", () => {
    const state = initialEditorState();
    const background = {
      kind: "library" as const,
      sceneId: "bg-451",
      title: "Classroom",
      time: "night" as const,
      url: "https://anibg.com/i/s/bg-451/night-1920.jpg",
    };
    const withBackground = reducer(state, { type: "setBackground", background });
    expect(withBackground.project.background).toEqual(background);
    expect(reducer(withBackground, { type: "undo" }).project.background).toBeNull();
  });
});

describe("restore", () => {
  it("hydrates a project with fresh history", () => {
    const state = withLayers(makeLayer("a"));
    const restored = reducer(state, {
      type: "restore",
      project: { background: null, layers: [makeLayer("z", "Saved")] },
    });
    expect(restored.project.layers[0]?.id).toBe("z");
    expect(restored.past).toHaveLength(0);
    expect(restored.future).toHaveLength(0);
  });
});

describe("history limit", () => {
  it("keeps at most HISTORY_LIMIT undo steps", () => {
    let state = initialEditorState();
    for (let index = 0; index < HISTORY_LIMIT + 20; index++) {
      state = reducer(state, { type: "addLayer", layer: makeLayer(`layer-${index}`) });
    }
    expect(state.past).toHaveLength(HISTORY_LIMIT);
  });
});
