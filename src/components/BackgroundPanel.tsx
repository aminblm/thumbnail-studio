import { useEffect, useState, type FormEvent } from "react";
import {
  errorMessage,
  randomBackground,
  searchBackgrounds,
  type SearchResult,
} from "../anibg/client";
import { TIME_OF_DAY, type Background, type Scene, type TimeOfDay, type TimeVariant } from "../domain/types";

interface Props {
  currentUrl: string | null;
  onSelect: (background: Background) => void;
}

const PAGE_SIZE = 24;

function imageForTime(scene: Scene, time: TimeOfDay): TimeVariant {
  return scene.images.find((variant) => variant.time === time) ?? scene.images[0]!;
}

function libraryBackground(scene: Scene, time: TimeOfDay): Background | null {
  const image = imageForTime(scene, time);
  if (!image) return null;
  return { kind: "library", sceneId: scene.id, title: scene.title, time: image.time, url: image.url };
}

function SceneCard({
  scene,
  activeUrl,
  onSelect,
}: {
  scene: Scene;
  activeUrl: string | null;
  onSelect: (background: Background) => void;
}) {
  const [time, setTime] = useState<TimeOfDay>(scene.hero);
  const image = imageForTime(scene, time);
  return (
    <div className={`scene-card${activeUrl === image.url ? " is-active" : ""}`}>
      <button
        type="button"
        className="scene-picture"
        onClick={() => onSelect(libraryBackground(scene, image.time)!)}
        title={`Use ${scene.title} (${image.time})`}
      >
        <img src={image.url} alt={scene.alt || scene.title} loading="lazy" />
      </button>
      <div className="scene-meta">
        <span className="scene-title" title={scene.title}>
          {scene.title}
        </span>
        <div className="time-switcher" role="group" aria-label="Time of day">
          {scene.images.map((variant) => (
            <button
              key={variant.time}
              type="button"
              className={variant.time === image.time ? "is-active" : ""}
              onClick={() => setTime(variant.time)}
            >
              {variant.time}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BackgroundPanel({ currentUrl, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState<TimeOfDay | "">("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(q: string, time: TimeOfDay | "", offset = 0) {
    setLoading(true);
    setError(null);
    try {
      const page = await searchBackgrounds({
        q,
        time: time || undefined,
        limit: PAGE_SIZE,
        offset: offset || undefined,
      });
      setResult((previous) =>
        offset > 0 && previous
          ? { scenes: [...previous.scenes, ...page.scenes], total: page.total }
          : page,
      );
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void search("", "");
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void search(query, timeFilter);
  }

  async function handleRandom() {
    setLoading(true);
    setError(null);
    try {
      const scene = await randomBackground(timeFilter || undefined);
      const background = libraryBackground(scene, timeFilter || scene.hero);
      if (background) onSelect(background);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <details className="panel" open>
      <summary>Background</summary>
      <form className="search-bar" onSubmit={handleSubmit}>
        <input
          type="search"
          value={query}
          placeholder="classroom, rooftop, night…"
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search backgrounds"
        />
        <select
          value={timeFilter}
          onChange={(event) => setTimeFilter(event.target.value as TimeOfDay | "")}
          aria-label="Time of day"
        >
          <option value="">any time</option>
          {TIME_OF_DAY.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </select>
        <button type="submit" disabled={loading}>
          Search
        </button>
        <button type="button" onClick={() => void handleRandom()} disabled={loading}>
          Random
        </button>
      </form>

      {error && (
        <p className="notice is-error" role="alert">
          {error}{" "}
          <button type="button" onClick={() => void search(query, timeFilter)}>
            Retry
          </button>
        </p>
      )}
      {loading && <p className="notice">Loading…</p>}

      <div className="scene-grid">
        {result?.scenes.map((scene) => (
          <SceneCard key={scene.id} scene={scene} activeUrl={currentUrl} onSelect={onSelect} />
        ))}
      </div>

      {result && result.scenes.length < result.total && (
        <button
          type="button"
          className="load-more"
          disabled={loading}
          onClick={() => void search(query, timeFilter, result.scenes.length)}
        >
          Load more ({result.scenes.length} of {result.total})
        </button>
      )}
      {result && result.scenes.length === 0 && !loading && (
        <p className="notice">No backgrounds matched. Try fewer words.</p>
      )}
    </details>
  );
}
