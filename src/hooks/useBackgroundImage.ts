import { useEffect, useState } from "react";
import type { Background } from "../domain/types";
import type { DrawableImage } from "../render/draw";

/** Loads the selected background into an image the canvas can draw and export. */
export function useBackgroundImage(background: Background | null): DrawableImage | null {
  const [image, setImage] = useState<DrawableImage | null>(null);
  const url = background?.url ?? null;

  useEffect(() => {
    if (!url) {
      setImage(null);
      return;
    }
    let cancelled = false;
    const element = new Image();
    // AniBG serves its pictures with `access-control-allow-origin: *`,
    // so a CORS-enabled load keeps the canvas exportable.
    element.crossOrigin = "anonymous";
    element.onload = () => {
      if (!cancelled) {
        setImage({ source: element, width: element.naturalWidth, height: element.naturalHeight });
      }
    };
    element.onerror = () => {
      if (!cancelled) setImage(null);
    };
    element.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);

  return image;
}
