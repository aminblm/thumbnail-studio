import type { TextLayer } from "./types";

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type MeasureText = (text: string, font: string) => number;

export const LINE_HEIGHT_FACTOR = 1.2;
export const SHADOW_PAD = 4;
export const HANDLE_SIZE = 12;
export const MIN_FONT_SIZE = 8;
export const MAX_FONT_SIZE = 400;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function fontString(layer: Pick<TextLayer, "fontSize" | "fontFamily" | "bold" | "italic">): string {
  return `${layer.italic ? "italic " : ""}${layer.bold ? 700 : 400} ${layer.fontSize}px ${layer.fontFamily}`;
}

export function layerLines(layer: TextLayer): string[] {
  return layer.text.split("\n");
}

function layerWidths(layer: TextLayer, measure: MeasureText): number[] {
  const font = fontString(layer);
  return layerLines(layer).map((line) => measure(line, font));
}

function layerPad(layer: TextLayer): number {
  return layer.strokeWidth + (layer.shadow ? SHADOW_PAD : 0);
}

export function measureLayerBox(layer: TextLayer, measure: MeasureText): Rect {
  const widths = layerWidths(layer, measure);
  const textWidth = Math.max(...widths, 0);
  const lineHeight = layer.fontSize * LINE_HEIGHT_FACTOR;
  const pad = layerPad(layer);
  const width = textWidth + pad * 2;
  const height = widths.length * lineHeight + pad * 2;
  return { x: layer.x - width / 2, y: layer.y - height / 2, width, height };
}

export interface LinePlacement {
  text: string;
  /** Left edge of the line. */
  x: number;
  /** Vertical centre of the line. */
  y: number;
}

export function placeLines(layer: TextLayer, measure: MeasureText): LinePlacement[] {
  const widths = layerWidths(layer, measure);
  const maxWidth = Math.max(...widths, 0);
  const left = layer.x - maxWidth / 2;
  const lineHeight = layer.fontSize * LINE_HEIGHT_FACTOR;
  const firstCentre = layer.y - (widths.length * lineHeight) / 2 + lineHeight / 2;
  return layerLines(layer).map((text, index) => {
    const width = widths[index] ?? 0;
    const x =
      layer.align === "left" ? left : layer.align === "right" ? left + maxWidth - width : layer.x - width / 2;
    return { text, x, y: firstCentre + index * lineHeight };
  });
}

export function hitTestLayer(layers: TextLayer[], point: Point, measure: MeasureText): string | null {
  for (let index = layers.length - 1; index >= 0; index--) {
    const layer = layers[index]!;
    const box = measureLayerBox(layer, measure);
    if (
      point.x >= box.x &&
      point.x <= box.x + box.width &&
      point.y >= box.y &&
      point.y <= box.y + box.height
    ) {
      return layer.id;
    }
  }
  return null;
}

export type HandleId = "nw" | "ne" | "sw" | "se";
export const HANDLE_IDS: HandleId[] = ["nw", "ne", "sw", "se"];

export function handleRects(box: Rect, size = HANDLE_SIZE): Record<HandleId, Rect> {
  const half = size / 2;
  const corner = (x: number, y: number): Rect => ({ x: x - half, y: y - half, width: size, height: size });
  return {
    nw: corner(box.x, box.y),
    ne: corner(box.x + box.width, box.y),
    sw: corner(box.x, box.y + box.height),
    se: corner(box.x + box.width, box.y + box.height),
  };
}

export function hitHandle(box: Rect, point: Point, size = HANDLE_SIZE): HandleId | null {
  const rects = handleRects(box, size);
  for (const id of HANDLE_IDS) {
    const rect = rects[id];
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    ) {
      return id;
    }
  }
  return null;
}

/**
 * Scales a layer from a corner drag. dx/dy are cumulative since the drag
 * started, and the layer passed in must be the one from drag start. The
 * corner opposite the dragged handle stays put.
 */
export function resizeLayer(
  layer: TextLayer,
  handle: HandleId,
  dx: number,
  dy: number,
  measure: MeasureText,
): TextLayer {
  const box = measureLayerBox(layer, measure);
  const signX = handle === "ne" || handle === "se" ? 1 : -1;
  const signY = handle === "sw" || handle === "se" ? 1 : -1;
  const delta = (dx * signX + dy * signY) / 2;
  const halfWidth = Math.max(box.width / 2, 1);
  const factor = Math.max(0.05, (halfWidth + delta) / halfWidth);
  const fontSize = clamp(Math.round(layer.fontSize * factor), MIN_FONT_SIZE, MAX_FONT_SIZE);
  const resized: TextLayer = {
    ...layer,
    fontSize,
    strokeWidth: clamp(Math.round(layer.strokeWidth * (fontSize / layer.fontSize)), 0, 40),
  };
  const anchor = OPPOSITE_HANDLE[handle];
  const oldAnchor = cornerPoint(box, anchor);
  const newAnchor = cornerPoint(measureLayerBox(resized, measure), anchor);
  return { ...resized, x: resized.x + (oldAnchor.x - newAnchor.x), y: resized.y + (oldAnchor.y - newAnchor.y) };
}

const OPPOSITE_HANDLE: Record<HandleId, HandleId> = { nw: "se", ne: "sw", sw: "ne", se: "nw" };

function cornerPoint(box: Rect, corner: HandleId): Point {
  switch (corner) {
    case "nw":
      return { x: box.x, y: box.y };
    case "ne":
      return { x: box.x + box.width, y: box.y };
    case "sw":
      return { x: box.x, y: box.y + box.height };
    case "se":
      return { x: box.x + box.width, y: box.y + box.height };
  }
}

export function nudge(layer: TextLayer, dx: number, dy: number): TextLayer {
  return { ...layer, x: layer.x + dx, y: layer.y + dy };
}
