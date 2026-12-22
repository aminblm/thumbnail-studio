import { useState } from "react";
import { AniBgError, errorMessage, generateBackground, getGeneration } from "../anibg/client";
import { loadApiKey, saveApiKey } from "../domain/persistence";
import { PAINT_TIMES, type Background, type PaintTime, type Quality } from "../domain/types";

interface Props {
  onPainted: (background: Background) => void;
}

const MAX_POLLS = 20;

export function GeneratePanel({ onPainted }: Props) {
  const [apiKey, setApiKey] = useState(() => loadApiKey(window.localStorage));
  const [prompt, setPrompt] = useState("");
  const [time, setTime] = useState<PaintTime>("sunset");
  const [quality, setQuality] = useState<Quality>("2k");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; buyUrl?: string } | null>(null);

  function updateKey(value: string) {
    setApiKey(value);
    saveApiKey(window.localStorage, value);
  }

  async function handleGenerate() {
    if (busy) return;
    const key = apiKey.trim();
    if (!key) {
      setError({ message: "Add your AniBG API key first." });
      return;
    }
    if (!prompt.trim()) {
      setError({ message: "Describe the background you want." });
      return;
    }
    setBusy(true);
    setError(null);
    setStatus("Painting…");
    try {
      const started = await generateBackground(key, { prompt: prompt.trim(), time, quality });
      let job = started.job;
      for (let attempt = 0; attempt < MAX_POLLS && job.status !== "done" && job.status !== "failed"; attempt++) {
        job = await getGeneration(key, job.id, 30);
        setStatus(`Painting… (${job.status})`);
      }
      if (job.status === "done" && job.image) {
        onPainted({ kind: "painted", jobId: job.id, prompt: prompt.trim(), url: job.image.url });
        setStatus(
          `Painted and placed as your background${started.credits ? ` (${started.credits.total} credits left)` : ""}.`,
        );
      } else if (job.status === "failed") {
        setStatus(null);
        setError({ message: job.error ?? "The picture didn't come out. Your credits were returned." });
      } else {
        setStatus("Still painting. The job continues in your AniBG account; check back in a moment.");
      }
    } catch (cause) {
      setStatus(null);
      setError({
        message: errorMessage(cause),
        buyUrl: cause instanceof AniBgError ? cause.buyUrl : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="panel">
      <summary>Paint a new background</summary>
      <p className="field-hint">
        Uses your AniBG key and paid credits: 2K costs 1 credit, 4K costs 2. Library backgrounds are free.
      </p>
      <label className="field">
        <span>API key</span>
        <input
          type="password"
          value={apiKey}
          placeholder="anibg_…"
          onChange={(event) => updateKey(event.target.value)}
          autoComplete="off"
        />
      </label>
      <label className="field">
        <span>Prompt</span>
        <textarea
          rows={3}
          value={prompt}
          placeholder="empty school rooftop, chain-link fence, water tank"
          onChange={(event) => setPrompt(event.target.value)}
        />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Time</span>
          <select value={time} onChange={(event) => setTime(event.target.value as PaintTime)}>
            {PAINT_TIMES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Quality</span>
          <select value={quality} onChange={(event) => setQuality(event.target.value as Quality)}>
            <option value="2k">2K (1 credit)</option>
            <option value="4k">4K (2 credits)</option>
          </select>
        </label>
      </div>
      <button type="button" className="wide" onClick={() => void handleGenerate()} disabled={busy}>
        {busy ? "Painting…" : "Paint background"}
      </button>
      {status && <p className="notice">{status}</p>}
      {error && (
        <p className="notice is-error" role="alert">
          {error.message}
          {error.buyUrl && (
            <>
              {" "}
              <a href={error.buyUrl} target="_blank" rel="noreferrer">
                Buy credits
              </a>
            </>
          )}
        </p>
      )}
    </details>
  );
}
