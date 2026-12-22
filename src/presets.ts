import { CANVAS_HEIGHT, CANVAS_WIDTH, type TextLayer } from "./domain/types";
import { BODY_FONT, DISPLAY_FONT } from "./fonts";

export type LayerStyle = Partial<Omit<TextLayer, "id">>;

export interface Preset {
  id: string;
  label: string;
  style: LayerStyle;
}

export const TEXT_PRESETS: Preset[] = [
  {
    id: "hook",
    label: "Hook",
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 120,
      color: "#ffe600",
      strokeColor: "#000000",
      strokeWidth: 8,
      shadow: true,
      bold: false,
      italic: false,
      align: "center",
    },
  },
  {
    id: "highlight",
    label: "Highlight",
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 72,
      color: "#ffffff",
      strokeColor: "#ff2d55",
      strokeWidth: 10,
      shadow: true,
      bold: false,
      italic: false,
      align: "center",
    },
  },
  {
    id: "subtitle",
    label: "Subtitle",
    style: {
      fontFamily: BODY_FONT,
      fontSize: 44,
      color: "#ffffff",
      strokeColor: "#000000",
      strokeWidth: 2,
      shadow: true,
      bold: true,
      italic: false,
      align: "center",
    },
  },
];

export function createLayer(id: string, text = "Your text"): TextLayer {
  return {
    id,
    text,
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    fontFamily: DISPLAY_FONT,
    fontSize: 96,
    color: "#ffffff",
    strokeColor: "#000000",
    strokeWidth: 6,
    shadow: true,
    bold: false,
    italic: false,
    align: "center",
  };
}

let layerCounter = 0;

export function nextLayerId(): string {
  layerCounter += 1;
  return `layer-${Date.now().toString(36)}-${layerCounter}`;
}
