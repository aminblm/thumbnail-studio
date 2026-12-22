import type { Dispatch } from "react";
import type { EditorAction } from "../domain/store";
import type { TextLayer } from "../domain/types";
import { createLayer, nextLayerId } from "../presets";

interface Props {
  layers: TextLayer[];
  selectedId: string | null;
  dispatch: Dispatch<EditorAction>;
}

export function LayersPanel({ layers, selectedId, dispatch }: Props) {
  const selected = layers.find((layer) => layer.id === selectedId) ?? null;

  return (
    <details className="panel" open>
      <summary>Layers</summary>
      <div className="layer-actions">
        <button
          type="button"
          onClick={() => dispatch({ type: "addLayer", layer: createLayer(nextLayerId()) })}
        >
          + Text
        </button>
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && dispatch({ type: "duplicateLayer", id: selected.id, newId: nextLayerId() })}
        >
          Duplicate
        </button>
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && dispatch({ type: "deleteLayer", id: selected.id })}
        >
          Delete
        </button>
      </div>
      {layers.length === 0 ? (
        <p className="field-hint">No text yet. Add one with “+ Text”.</p>
      ) : (
        <ul className="layer-list">
          {[...layers].reverse().map((layer) => (
            <li
              key={layer.id}
              className={layer.id === selectedId ? "is-selected" : ""}
              onClick={() => dispatch({ type: "selectLayer", id: layer.id })}
            >
              <span className="layer-name">{layer.text.split("\n")[0] || "(empty)"}</span>
              <span className="layer-order">
                <button
                  type="button"
                  title="Bring forward"
                  onClick={(event) => {
                    event.stopPropagation();
                    dispatch({ type: "moveLayer", id: layer.id, direction: "up" });
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  title="Send backward"
                  onClick={(event) => {
                    event.stopPropagation();
                    dispatch({ type: "moveLayer", id: layer.id, direction: "down" });
                  }}
                >
                  ↓
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
