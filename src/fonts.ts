import antonUrl from "./assets/fonts/Anton-Regular.woff2?url";
import interUrl from "./assets/fonts/Inter-Variable.woff2?url";

export const DISPLAY_FONT = '"Anton", Impact, "Arial Black", sans-serif';
export const BODY_FONT = '"Inter", "Segoe UI", Arial, sans-serif';

export const FONT_OPTIONS = [
  { label: "Anton (display)", value: DISPLAY_FONT },
  { label: "Inter (clean)", value: BODY_FONT },
  { label: "Impact (system)", value: 'Impact, "Arial Black", sans-serif' },
  { label: "Georgia (serif)", value: 'Georgia, "Times New Roman", serif' },
  { label: "Courier (mono)", value: '"Courier New", monospace' },
];

/** Loads the bundled fonts so the canvas measures and draws with them, not a fallback. */
export async function loadBundledFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const faces = [
    new FontFace("Anton", `url(${antonUrl})`, { weight: "400" }),
    new FontFace("Inter", `url(${interUrl})`, { weight: "100 900" }),
  ];
  await Promise.all(
    faces.map(async (face) => {
      await face.load();
      document.fonts.add(face);
    }),
  );
}
