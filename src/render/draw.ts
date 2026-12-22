import {
  fontString,
  handleRects,
  HANDLE_IDS,
  measureLayerBox,
  placeLines,
  type Rect,
} from "../domain/layout";
import { CANVAS_HEIGHT, CANVAS_WIDTH, type TextLayer } from "../domain/types";

export interface DrawableImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}

/** The largest centred rectangle of the target's aspect that the image covers. */
export function coverRect(
  imageWidth: number,
  imageHeight: number,
  targetWidth: number,
  targetHeight: number,
): Rect {
  const scale = Math.max(targetWidth / imageWidth, targetHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return { x: (targetWidth - width) / 2, y: (targetHeight - height) / 2, width, height };
}

export function drawBackground(ctx: CanvasRenderingContext2D, background: DrawableImage | null): void {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = "#161616";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (!background) return;
  const rect = coverRect(background.width, background.height, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.drawImage(background.source, rect.x, rect.y, rect.width, rect.height);
}

export function drawLayer(ctx: CanvasRenderingContext2D, layer: TextLayer): void {
  if (!layer.text) return;
  ctx.save();
  ctx.font = fontString(layer);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  const lines = placeLines(layer, (text) => ctx.measureText(text).width);
  if (layer.strokeWidth > 0) {
    ctx.lineWidth = layer.strokeWidth * 2;
    ctx.strokeStyle = layer.strokeColor;
    for (const line of lines) ctx.strokeText(line.text, line.x, line.y);
  }
  ctx.fillStyle = layer.color;
  if (layer.shadow) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
  }
  for (const line of lines) ctx.fillText(line.text, line.x, line.y);
  ctx.restore();
}

export function drawSelection(ctx: CanvasRenderingContext2D, layer: TextLayer): void {
  ctx.save();
  ctx.font = fontString(layer);
  const box = measureLayerBox(layer, (text) => ctx.measureText(text).width);
  ctx.strokeStyle = "#4da3ff";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(box.x, box.y, box.width, box.height);
  ctx.setLineDash([]);
  for (const id of HANDLE_IDS) {
    const rect = handleRects(box)[id];
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  }
  ctx.restore();
}

export interface ThumbnailOptions {
  background: DrawableImage | null;
  layers: TextLayer[];
  selectedId?: string | null;
}

export function drawThumbnail(ctx: CanvasRenderingContext2D, options: ThumbnailOptions): void {
  drawBackground(ctx, options.background);
  for (const layer of options.layers) drawLayer(ctx, layer);
  const selected = options.layers.find((layer) => layer.id === options.selectedId);
  if (selected) drawSelection(ctx, selected);
}
