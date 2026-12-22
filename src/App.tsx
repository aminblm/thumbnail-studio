import { useEffect, useReducer, useState } from "react";
import { BackgroundPanel } from "./components/BackgroundPanel";
import { CanvasStage } from "./components/CanvasStage";
import { GeneratePanel } from "./components/GeneratePanel";
import { LayersPanel } from "./components/LayersPanel";
import { TextPanel } from "./components/TextPanel";
import { nudge } from "./domain/layout";
import { PROJECT_STORAGE_KEY, parseProject, serializeProject } from "./domain/persistence";
import { initialEditorState, reducer } from "./domain/store";
import { loadBundledFonts } from "./fonts";
import { useBackgroundImage } from "./hooks/useBackgroundImage";
import { exportThumbnail } from "./render/export";

const restored = parseProject(window.localStorage.getItem(PROJECT_STORAGE_KEY));

export function App() {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialEditorState(restored ?? undefined));
  const backgroundImage = useBackgroundImage(state.project.background);
  const [fontsReady, setFontsReady] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const selectedLayer = state.project.layers.find((layer) => layer.id === state.selectedLayerId) ?? null;

  useEffect(() => {
    let cancelled = false;
    void loadBundledFonts().then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(PROJECT_STORAGE_KEY, serializeProject(state.project));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [state.project]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? "redo" : "undo" });
        return;
      }
      if (mod && event.key.toLowerCase() === "y") {
        event.preventDefault();
        dispatch({ type: "redo" });
        return;
      }
      if (event.key === "Escape") {
        dispatch({ type: "selectLayer", id: null });
        return;
      }
      const selected = state.project.layers.find((layer) => layer.id === state.selectedLayerId);
      if (!selected) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        dispatch({ type: "deleteLayer", id: selected.id });
        return;
      }
      const step = event.shiftKey ? 10 : 1;
      const deltas: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const delta = deltas[event.key];
      if (delta) {
        event.preventDefault();
        const moved = nudge(selected, delta[0], delta[1]);
        dispatch({
          type: "updateLayer",
          id: selected.id,
          patch: { x: moved.x, y: moved.y },
          transient: true,
        });
        dispatch({ type: "endTransient" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.project.layers, state.selectedLayerId]);

  async function handleExport() {
    setExportError(null);
    try {
      await exportThumbnail(backgroundImage, state.project.layers);
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Thumbnail Studio</h1>
        <div className="header-actions">
          <button type="button" onClick={() => dispatch({ type: "undo" })} disabled={state.past.length === 0}>
            Undo
          </button>
          <button type="button" onClick={() => dispatch({ type: "redo" })} disabled={state.future.length === 0}>
            Redo
          </button>
          <button type="button" className="primary" onClick={() => void handleExport()}>
            Download PNG
          </button>
        </div>
      </header>

      {exportError && (
        <p className="notice is-error export-error" role="alert">
          {exportError}
        </p>
      )}

      <main className="workspace">
        <section className="stage">
          <CanvasStage
            background={backgroundImage}
            layers={state.project.layers}
            selectedId={state.selectedLayerId}
            fontsReady={fontsReady}
            dispatch={dispatch}
          />
        </section>
        <aside className="sidebar">
          <BackgroundPanel
            currentUrl={state.project.background?.url ?? null}
            onSelect={(background) => dispatch({ type: "setBackground", background })}
          />
          <GeneratePanel onPainted={(background) => dispatch({ type: "setBackground", background })} />
          <TextPanel layer={selectedLayer} dispatch={dispatch} />
          <LayersPanel layers={state.project.layers} selectedId={state.selectedLayerId} dispatch={dispatch} />
        </aside>
      </main>
    </div>
  );
}
