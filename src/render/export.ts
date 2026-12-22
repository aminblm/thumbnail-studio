import { CANVAS_HEIGHT, CANVAS_WIDTH, type TextLayer } from "../domain/types";
import { drawThumbnail, type DrawableImage } from "./draw";

export async function renderThumbnailBlob(
  background: DrawableImage | null,
  layers: TextLayer[],
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser");
  drawThumbnail(ctx, { background, layers, selectedId: null });
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The browser could not export the thumbnail"))),
      "image/png",
    );
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportThumbnail(
  background: DrawableImage | null,
  layers: TextLayer[],
  filename = "thumbnail.png",
): Promise<void> {
  downloadBlob(await renderThumbnailBlob(background, layers), filename);
}
