import { useCallback, useEffect, useRef, useState, type Dispatch, type PointerEvent } from "react";
import {
  HANDLE_SIZE,
  hitHandle,
  hitTestLayer,
  measureLayerBox,
  resizeLayer,
  type HandleId,
} from "../domain/layout";
import type { EditorAction } from "../domain/store";
import { CANVAS_HEIGHT, CANVAS_WIDTH, type TextLayer } from "../domain/types";
import type { DrawableImage } from "../render/draw";
import { drawThumbnail } from "../render/draw";

interface Props {
  background: DrawableImage | null;
  layers: TextLayer[];
  selectedId: string | null;
  fontsReady: boolean;
  dispatch: Dispatch<EditorAction>;
}

interface Point {
  x: number;
  y: number;
}

type Drag =
  | { kind: "move"; startLayer: TextLayer; startPoint: Point }
  | { kind: "resize"; handle: HandleId; startLayer: TextLayer; startPoint: Point };

export function CanvasStage({ background, layers, selectedId, fontsReady, dispatch }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<TextLayer | null>(null);

  const measure = useCallback((text: string, font: string): number => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return text.length * 10;
    ctx.save();
    ctx.font = font;
    const width = ctx.measureText(text).width;
    ctx.restore();
    return width;
  }, []);

  const displayLayers = layers.map((layer) => (preview && layer.id === preview.id ? preview : layer));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawThumbnail(ctx, { background, layers: displayLayers, selectedId });
  }, [background, layers, selectedId, preview, fontsReady]);

  function toCanvasPoint(event: PointerEvent<HTMLCanvasElement>): Point {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const point = toCanvasPoint(event);
    const selected = layers.find((layer) => layer.id === selectedId);
    if (selected) {
      const box = measureLayerBox(selected, measure);
      const handle = hitHandle(box, point, HANDLE_SIZE);
      if (handle) {
        dragRef.current = { kind: "resize", handle, startLayer: selected, startPoint: point };
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
    }
    const hitId = hitTestLayer(layers, point, measure);
    dispatch({ type: "selectLayer", id: hitId });
    const hitLayer = layers.find((layer) => layer.id === hitId);
    if (hitLayer) {
      dragRef.current = { kind: "move", startLayer: hitLayer, startPoint: point };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = toCanvasPoint(event);
    const dx = point.x - drag.startPoint.x;
    const dy = point.y - drag.startPoint.y;
    if (drag.kind === "move") {
      setPreview({ ...drag.startLayer, x: drag.startLayer.x + dx, y: drag.startLayer.y + dy });
    } else {
      setPreview(resizeLayer(drag.startLayer, drag.handle, dx, dy, measure));
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (preview) {
      const patch =
        drag.kind === "move" ? { x: preview.x, y: preview.y } : { fontSize: preview.fontSize };
      dispatch({ type: "updateLayer", id: drag.startLayer.id, patch });
    }
    setPreview(null);
  }

  return (
    <div className="stage-frame">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="stage-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      {!background && <p className="stage-hint">Pick a background on the right, then drop text on top.</p>}
    </div>
  );
}
