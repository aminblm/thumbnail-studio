# Thumbnail Studio

A browser app for making YouTube thumbnails (1280×720) from AniBG anime backgrounds with editable text overlays.

## Run

```bash
npm install
npm run dev        # Vite dev server
npm test           # Vitest
npm run typecheck  # TypeScript
npm run build      # static build in dist/
```

## Backgrounds

Backgrounds come from the [AniBG](https://anibg.com/developers/) API:

- **Library search** is free and needs no key: `GET /api/v1/search`.
- **Painting a new background** uses your own AniBG API key (stored in this browser's localStorage) and spends bought credits: `POST /api/v1/generate` followed by job polling. 2K costs 1 credit, 4K costs 2.

AniBG images are served with `access-control-allow-origin: *`, so the canvas stays exportable without a proxy.

## Layout

- `src/domain/` – types, layer store with undo/redo, text layout, persistence.
- `src/anibg/` – API client.
- `src/render/` – canvas drawing and PNG export.
- `src/components/` – canvas stage and editing panels.
- `src/hooks/` – React hooks such as background image loading.
- `src/fonts.ts`, `src/presets.ts` – bundled fonts and text style presets.
