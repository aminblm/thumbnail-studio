import type { Dispatch } from "react";
import type { EditorAction } from "../domain/store";
import type { TextLayer } from "../domain/types";
import { FONT_OPTIONS } from "../fonts";
import { TEXT_PRESETS, type LayerStyle } from "../presets";

interface Props {
  layer: TextLayer | null;
  dispatch: Dispatch<EditorAction>;
}

export function TextPanel({ layer, dispatch }: Props) {
  if (!layer) {
    return (
      <details className="panel">
        <summary>Text</summary>
        <p className="field-hint">Add a text layer, then select it on the canvas or in the layers list to style it.</p>
      </details>
    );
  }

  const set = (patch: LayerStyle, transient = false) =>
    dispatch({ type: "updateLayer", id: layer.id, patch, transient });
  const endTransient = () => dispatch({ type: "endTransient" });

  return (
    <details className="panel" open>
      <summary>Text</summary>

      <div className="preset-row" role="group" aria-label="Style presets">
        {TEXT_PRESETS.map((preset) => (
          <button key={preset.id} type="button" onClick={() => set(preset.style)}>
            {preset.label}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Content</span>
        <textarea
          rows={2}
          value={layer.text}
          onChange={(event) => set({ text: event.target.value })}
        />
      </label>

      <label className="field">
        <span>Font</span>
        <select value={layer.fontFamily} onChange={(event) => set({ fontFamily: event.target.value })}>
          {FONT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Size: {layer.fontSize}px</span>
        <input
          type="range"
          min={8}
          max={300}
          value={layer.fontSize}
          onChange={(event) => set({ fontSize: Number(event.target.value) }, true)}
          onPointerUp={endTransient}
          onKeyUp={endTransient}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Color</span>
          <input type="color" value={layer.color} onChange={(event) => set({ color: event.target.value })} />
        </label>
        <label className="field">
          <span>Outline</span>
          <input
            type="color"
            value={layer.strokeColor}
            onChange={(event) => set({ strokeColor: event.target.value })}
          />
        </label>
      </div>

      <label className="field">
        <span>Outline width: {layer.strokeWidth}px</span>
        <input
          type="range"
          min={0}
          max={20}
          value={layer.strokeWidth}
          onChange={(event) => set({ strokeWidth: Number(event.target.value) }, true)}
          onPointerUp={endTransient}
          onKeyUp={endTransient}
        />
      </label>

      <div className="toggle-row">
        <label className="toggle">
          <input
            type="checkbox"
            checked={layer.shadow}
            onChange={(event) => set({ shadow: event.target.checked })}
          />
          Shadow
        </label>
        <button
          type="button"
          className={layer.bold ? "is-active" : ""}
          onClick={() => set({ bold: !layer.bold })}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={layer.italic ? "is-active" : ""}
          onClick={() => set({ italic: !layer.italic })}
        >
          <em>I</em>
        </button>
        <div className="align-row" role="group" aria-label="Alignment">
          {(["left", "center", "right"] as const).map((align) => (
            <button
              key={align}
              type="button"
              className={layer.align === align ? "is-active" : ""}
              onClick={() => set({ align })}
            >
              {align === "left" ? "⇤" : align === "center" ? "⇔" : "⇥"}
            </button>
          ))}
        </div>
      </div>

      <div className="field-row">
        <label className="field">
          <span>X</span>
          <input
            type="number"
            value={Math.round(layer.x)}
            onChange={(event) => set({ x: Number(event.target.value) })}
          />
        </label>
        <label className="field">
          <span>Y</span>
          <input
            type="number"
            value={Math.round(layer.y)}
            onChange={(event) => set({ y: Number(event.target.value) })}
          />
        </label>
      </div>
    </details>
  );
}
