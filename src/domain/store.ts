import type { Background, Project, TextLayer } from "./types";

export const HISTORY_LIMIT = 100;

export interface EditorState {
  project: Project;
  selectedLayerId: string | null;
  past: Project[];
  future: Project[];
  /** True while a drag or slider is streaming transient updates into one undo step. */
  coalescing: boolean;
}

export type EditorAction =
  | { type: "setBackground"; background: Background | null }
  | { type: "addLayer"; layer: TextLayer }
  | { type: "updateLayer"; id: string; patch: Partial<Omit<TextLayer, "id">>; transient?: boolean }
  | { type: "endTransient" }
  | { type: "deleteLayer"; id: string }
  | { type: "duplicateLayer"; id: string; newId: string }
  | { type: "moveLayer"; id: string; direction: "up" | "down" }
  | { type: "selectLayer"; id: string | null }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "restore"; project: Project };

export const emptyProject: Project = { background: null, layers: [] };

export function initialEditorState(project: Project = emptyProject): EditorState {
  return { project, selectedLayerId: null, past: [], future: [], coalescing: false };
}

function pushHistory(state: EditorState, project: Project): EditorState {
  return {
    ...state,
    project,
    past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.project],
    future: [],
    coalescing: false,
  };
}

function updateLayer(state: EditorState, id: string, patch: Partial<Omit<TextLayer, "id">>, transient: boolean) {
  const layers = state.project.layers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer));
  const project = { ...state.project, layers };
  if (transient) {
    const base = state.coalescing
      ? state
      : { ...state, past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.project], future: [] };
    return { ...base, project, coalescing: true };
  }
  return pushHistory(state, project);
}

export function reducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "setBackground":
      return pushHistory(state, { ...state.project, background: action.background });

    case "addLayer":
      return {
        ...pushHistory(state, { ...state.project, layers: [...state.project.layers, action.layer] }),
        selectedLayerId: action.layer.id,
      };

    case "updateLayer":
      return updateLayer(state, action.id, action.patch, action.transient ?? false);

    case "endTransient":
      return state.coalescing ? { ...state, coalescing: false } : state;

    case "deleteLayer": {
      const layers = state.project.layers.filter((layer) => layer.id !== action.id);
      const next = pushHistory(state, { ...state.project, layers });
      return {
        ...next,
        selectedLayerId: state.selectedLayerId === action.id ? null : state.selectedLayerId,
      };
    }

    case "duplicateLayer": {
      const index = state.project.layers.findIndex((layer) => layer.id === action.id);
      if (index === -1) return state;
      const copy: TextLayer = { ...state.project.layers[index]!, id: action.newId };
      const layers = [...state.project.layers];
      layers.splice(index + 1, 0, copy);
      return { ...pushHistory(state, { ...state.project, layers }), selectedLayerId: copy.id };
    }

    case "moveLayer": {
      const index = state.project.layers.findIndex((layer) => layer.id === action.id);
      const target = action.direction === "up" ? index + 1 : index - 1;
      if (index === -1 || target < 0 || target >= state.project.layers.length) return state;
      const layers = [...state.project.layers];
      const [layer] = layers.splice(index, 1);
      layers.splice(target, 0, layer!);
      return pushHistory(state, { ...state.project, layers });
    }

    case "selectLayer":
      return { ...state, selectedLayerId: action.id, coalescing: false };

    case "undo": {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1]!;
      return {
        ...state,
        project: previous,
        past: state.past.slice(0, -1),
        future: [state.project, ...state.future],
        coalescing: false,
      };
    }

    case "redo": {
      if (state.future.length === 0) return state;
      const next = state.future[0]!;
      return {
        ...state,
        project: next,
        past: [...state.past, state.project],
        future: state.future.slice(1),
        coalescing: false,
      };
    }

    case "restore":
      return initialEditorState(action.project);

    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
