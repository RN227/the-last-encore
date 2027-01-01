import {
  PREDICTION_METHODOLOGY_BLURB,
  capitalizeReason,
  predictionAriaLabel,
  predictionColumnQuestion,
  predictionShortLabel,
  type RegionalPrediction,
} from "@/lib/prediction";
import type { WatchType } from "@/lib/schema";

function MiniBar({ score, size = "sm" }: { score: number; size?: "sm" | "md" }) {
  const width = Math.max(0, Math.min(100, score));
  const track = size === "md" ? "h-1.5 w-16" : "h-1 w-14";
  return (
    <span
      className={`inline-block shrink-0 overflow-hidden rounded-full bg-border align-middle ${track}`}
      aria-hidden="true"
    >
      <span className="block h-full rounded-full bg-amber/75" style={{ width: `${width}%` }} />
    </span>
  );
}

function estimateMetaLabel(rows: RegionalPrediction[], watchType: WatchType): string {
  if (watchType === "reunion") return "Reunion";
  if (rows.length >= 2) return "2 regions";
  return "1 region";
}

function RegionColumn({ row }: { row: RegionalPrediction }) {
  const regionLabel = row.scope === "global" ? "Reunion" : row.scope === "us" ? "US" : "Europe";
  return (
    <div>
      <p className="label-mono text-muted">{regionLabel}</p>
      <p className="mt-3 text-sm leading-5 text-ink">{predictionColumnQuestion(row.scope)}</p>
      <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
        <MiniBar score={row.score} size="md" />
        <span>{row.score}%</span>
      </p>
      <ul className="mt-4 space-y-2">
        {row.reasons.map((reason) => (
          <li key={reason} className="flex gap-2 text-sm leading-5 text-muted">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" aria-hidden="true" />
            <span>{capitalizeReason(reason)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OnTourNote({ region }: { region: "europe" | "us" }) {
  const label = region === "us" ? "US" : "Europe";
  return (
    <div>
      <p className="label-mono text-muted">{label}</p>
      <p className="mt-3 text-sm leading-6 text-muted">{label}: on tour, no estimate</p>
    </div>
  );
}

/** Compact Est. line under the band name — one link to #estimate. */
export function PredictionEstimateLink({ rows }: { rows: RegionalPrediction[] }) {
  if (rows.length === 0) return null;

  return (
    <a
      href="#estimate"
      aria-label={predictionAriaLabel(rows)}
      className="mt-3 inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 gap-y-1 py-3 text-sm leading-5 text-muted hover:text-ink sm:min-h-0 sm:py-0"
    >
      <span>Est.</span>
      {rows.map((row, index) => (
        <span key={row.scope} className="inline-flex items-center gap-x-2">
          {index > 0 ? <span aria-hidden="true">·</span> : null}
          <span>{predictionShortLabel(row.scope)}</span>
          <MiniBar score={row.score} />
          <span>{row.score}%</span>
        </span>
      ))}
    </a>
  );
}

/**
 * Full estimate breakdown below the signal log — sibling card to Signal log.
 */
export function PredictionEstimateSection({
  rows,
  watchType,
  europeTouring = false,
  usTouring = false,
}: {
  rows: RegionalPrediction[];
  watchType: WatchType;
  europeTouring?: boolean;
  usTouring?: boolean;
}) {
  if (rows.length === 0) return null;

  const europe = rows.find((row) => row.scope === "europe") ?? null;
  const us = rows.find((row) => row.scope === "us") ?? null;
  const global = rows.find((row) => row.scope === "global") ?? null;

  const showEuropeCol = Boolean(europe) || (Boolean(us) && europeTouring);
  const showUsCol = Boolean(us) || (Boolean(europe) && usTouring);
  const sideBySide = watchType !== "reunion" && showEuropeCol && showUsCol;

  return (
    <section
      id="estimate"
      className="mt-10 scroll-mt-8 overflow-hidden rounded-xl border border-border bg-surface"
      aria-labelledby="estimate-heading"
    >
      <div className="flex items-center gap-3 px-5 py-4">
        <h2 id="estimate-heading" className="font-display text-2xl text-ink">
          Our estimate
        </h2>
        <span className="label-mono text-muted">{estimateMetaLabel(rows, watchType)}</span>
      </div>

      <div className="border-t border-border px-5 pb-5 pt-4">
        {global ? (
          <RegionColumn row={global} />
        ) : sideBySide ? (
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-0">
            <div className="sm:pr-6">
              {europe ? <RegionColumn row={europe} /> : <OnTourNote region="europe" />}
            </div>
            <div className="border-t border-hairline pt-6 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              {us ? <RegionColumn row={us} /> : <OnTourNote region="us" />}
            </div>
          </div>
        ) : europe ? (
          <RegionColumn row={europe} />
        ) : us ? (
          <RegionColumn row={us} />
        ) : null}

        <p className="mt-5 text-sm leading-6 text-muted">Based on press signals, not an announcement.</p>

        <details className="mt-3">
          <summary className="tap-target cursor-pointer font-mono text-[11px] leading-none tracking-wide text-muted hover:text-ink">
            How we score this
          </summary>
          <p className="mt-3 text-sm leading-6 text-muted">{PREDICTION_METHODOLOGY_BLURB}</p>
        </details>
      </div>
    </section>
  );
}
