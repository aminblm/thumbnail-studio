import { describe, expect, it } from "vitest";
import {
  fontString,
  handleRects,
  hitHandle,
  hitTestLayer,
  measureLayerBox,
  nudge,
  placeLines,
  resizeLayer,
  type MeasureText,
} from "./layout";
import type { TextLayer } from "./types";

const measure: MeasureText = (text) => text.length * 10;

const base: TextLayer = {
  id: "layer-1",
  text: "Hi",
  x: 640,
  y: 360,
  fontFamily: "Inter, sans-serif",
  fontSize: 20,
  color: "#ffffff",
  strokeColor: "#000000",
  strokeWidth: 0,
  shadow: false,
  bold: false,
  italic: false,
  align: "center",
};

describe("fontString", () => {
  it("puts style before weight in the canvas font shorthand", () => {
    expect(fontString({ ...base, bold: true, italic: true })).toBe("italic 700 20px Inter, sans-serif");
  });

  it("uses a regular weight by default", () => {
    expect(fontString(base)).toBe("400 20px Inter, sans-serif");
  });
});

describe("measureLayerBox", () => {
  it("wraps the widest line and stacks every line at 1.2x the font size", () => {
    const box = measureLayerBox({ ...base, text: "Hi\nthere", strokeWidth: 2 }, measure);
    // widest line "there" = 50, plus 2px of stroke on each side; height 2 lines * 24 + 4
    expect(box).toEqual({ x: 613, y: 334, width: 54, height: 52 });
  });

  it("adds room for the shadow", () => {
    const box = measureLayerBox({ ...base, text: "Hi\nthere", strokeWidth: 2, shadow: true }, measure);
    expect(box).toEqual({ x: 609, y: 330, width: 62, height: 60 });
  });
});

describe("placeLines", () => {
  const twoLines = { ...base, text: "Hi\nthere" };

  it("left-aligns every line at the block's left edge", () => {
    expect(placeLines({ ...twoLines, align: "left" }, measure)).toEqual([
      { text: "Hi", x: 615, y: 348 },
      { text: "there", x: 615, y: 372 },
    ]);
  });

  it("centres each line on the layer's x", () => {
    expect(placeLines({ ...twoLines, align: "center" }, measure)).toEqual([
      { text: "Hi", x: 630, y: 348 },
      { text: "there", x: 615, y: 372 },
    ]);
  });

  it("right-aligns short lines to the block's right edge", () => {
    expect(placeLines({ ...twoLines, align: "right" }, measure)).toEqual([
      { text: "Hi", x: 645, y: 348 },
      { text: "there", x: 615, y: 372 },
    ]);
  });
});

describe("hitTestLayer", () => {
  it("returns the topmost layer under the point", () => {
    const lower = { ...base, id: "a" };
    const upper = { ...base, id: "b" };
    expect(hitTestLayer([lower, upper], { x: 640, y: 360 }, measure)).toBe("b");
  });

  it("returns null when the point misses every layer", () => {
    expect(hitTestLayer([base], { x: 0, y: 0 }, measure)).toBeNull();
  });
});

describe("handles", () => {
  const box = { x: 100, y: 100, width: 200, height: 100 };

  it("puts a square at each corner of the box", () => {
    expect(handleRects(box, 10)).toEqual({
      nw: { x: 95, y: 95, width: 10, height: 10 },
      ne: { x: 295, y: 95, width: 10, height: 10 },
      sw: { x: 95, y: 195, width: 10, height: 10 },
      se: { x: 295, y: 195, width: 10, height: 10 },
    });
  });

  it("hits a corner within its square and nothing elsewhere", () => {
    expect(hitHandle(box, { x: 297, y: 197 }, 10)).toBe("se");
    expect(hitHandle(box, { x: 150, y: 150 }, 10)).toBeNull();
  });
});

describe("resizeLayer", () => {
  it("scales the font size when the south-east handle is dragged outwards", () => {
    const layer = { ...base, text: "hello", fontSize: 40 };
    // box width is 50; dragging out by 50 doubles the half-width
    expect(resizeLayer(layer, "se", 50, 0, measure).fontSize).toBe(80);
  });

  it("scales up when the north-west handle is dragged away from the centre", () => {
    const layer = { ...base, text: "hello", fontSize: 40 };
    expect(resizeLayer(layer, "nw", -50, 0, measure).fontSize).toBe(80);
  });

  it("clamps the font size to a usable range", () => {
    const layer = { ...base, text: "hello", fontSize: 40 };
    expect(resizeLayer(layer, "se", 100000, 0, measure).fontSize).toBe(400);
    expect(resizeLayer(layer, "se", -100000, 0, measure).fontSize).toBe(8);
  });

  it("keeps the opposite corner fixed when the north-west handle is dragged", () => {
    const layer = { ...base, text: "hello", fontSize: 40 };
    // box is 50x48 centred at (640, 360), so its south-east corner is (665, 384)
    const resized = resizeLayer(layer, "nw", -50, 0, measure);
    expect(resized.fontSize).toBe(80);
    const box = measureLayerBox(resized, measure);
    expect(box.x + box.width).toBeCloseTo(665);
    expect(box.y + box.height).toBeCloseTo(384);
  });

  it("keeps the outline proportional to the text", () => {
    const layer = { ...base, text: "hello", fontSize: 40, strokeWidth: 4 };
    const resized = resizeLayer(layer, "se", 50, 0, measure);
    expect(resized.strokeWidth / resized.fontSize).toBeCloseTo(4 / 40, 1);
  });
});

describe("nudge", () => {
  it("moves the layer by the given delta", () => {
    expect(nudge(base, 5, -5)).toMatchObject({ x: 645, y: 355 });
  });
});
