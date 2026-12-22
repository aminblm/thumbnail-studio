export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export type TimeOfDay = "day" | "sunset" | "night";
export type PaintTime = TimeOfDay | "rain" | "snow";
export type Quality = "2k" | "4k";

export const TIME_OF_DAY: readonly TimeOfDay[] = ["day", "sunset", "night"];
export const PAINT_TIMES: readonly PaintTime[] = ["day", "sunset", "night", "rain", "snow"];

/** A picture of a scene at one time of day, as the AniBG API lists it. */
export interface TimeVariant {
  time: TimeOfDay;
  url: string;
}

/** One library scene: a place painted at a hero time, available in several times. */
export interface Scene {
  id: string;
  title: string;
  place: string;
  times: TimeOfDay[];
  hero: TimeOfDay;
  page: string;
  alt: string;
  images: TimeVariant[];
}

/** What sits behind the text: a library picture or a painted one. */
export type Background =
  | {
      kind: "library";
      sceneId: string;
      title: string;
      time: TimeOfDay;
      url: string;
    }
  | {
      kind: "painted";
      jobId: string;
      prompt: string;
      url: string;
    };

export interface TextLayer {
  id: string;
  text: string;
  /** Centre of the layer box, in canvas pixels. */
  x: number;
  y: number;
  fontFamily: string;
  fontSize: number;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  shadow: boolean;
  bold: boolean;
  italic: boolean;
  align: "left" | "center" | "right";
}

export interface Project {
  background: Background | null;
  /** Back to front: the last layer is drawn on top. */
  layers: TextLayer[];
}
