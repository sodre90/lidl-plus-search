import { useRef, useState } from "react";
import { streamSync, type SyncEvent } from "../api";
import { useI18n } from "../i18n";

type Status =
  | { kind: "idle" }
  | { kind: "running"; text: string }
  | { kind: "done"; text: string }
  | { kind: "error"; text: string };

/** Triggers a receipt sync and shows live progress streamed from the server.
 * Calls onSynced() when a sync finishes so the app can refresh its data. */
export function SyncButton({ onSynced }: { onSynced: () => void }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const clearTimer = useRef<number | undefined>(undefined);

  const running = status.kind === "running";

  const handle = (e: SyncEvent) => {
    switch (e.type) {
      case "progress": {
        const pct = e.total > 0 ? ` · ${Math.min(100, Math.round(((e.fetched + e.skipped) / e.total) * 100))}%` : "";
        setStatus({
          kind: "running",
          text: `${t.sync.progress(e.fetched, e.skipped)}${pct}`,
        });
        break;
      }
      case "done": {
        setStatus({
          kind: "done",
          text: t.sync.done(e.fetched),
        });
        onSynced();
        break;
      }
      case "error":
        setStatus({ kind: "error", text: e.message });
        break;
      // "note" warnings are not surfaced in the button to keep it compact.
    }
  };

  const start = async () => {
    if (running) return;
    window.clearTimeout(clearTimer.current);
    setStatus({ kind: "running", text: t.sync.starting });
    try {
      await streamSync(handle);
    } catch (err) {
      setStatus({ kind: "error", text: String((err as Error).message ?? err) });
    }
    // Fade the result back to idle after a few seconds.
    clearTimer.current = window.setTimeout(() => setStatus({ kind: "idle" }), 6000);
  };

  return (
    <div className="sync">
      <button
        className="sync-btn"
        onClick={start}
        disabled={running}
        title={t.sync.title}
      >
        <span className={running ? "spin" : ""} aria-hidden="true">
          ⟳
        </span>
        {running ? t.sync.running : t.sync.button}
      </button>
      {status.kind !== "idle" && (
        <span className={`sync-status sync-${status.kind}`}>{status.text}</span>
      )}
    </div>
  );
}
