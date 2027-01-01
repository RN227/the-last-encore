import {
  PREDICTION_METHODOLOGY_BLURB,
  predictionAriaLabel,
  predictionEstimateTopic,
  predictionShortLabel,
  type RegionalPrediction,
} from "@/lib/prediction";

function MiniBar({ score }: { score: number }) {
  const width = Math.max(0, Math.min(100, score));
  return (
    <span
      className="inline-block h-1 w-14 shrink-0 overflow-hidden rounded-full bg-border align-middle"
      aria-hidden="true"
    >
      <span className="block h-full rounded-full bg-amber/75" style={{ width: `${width}%` }} />
    </span>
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
 * Full estimate breakdown below the signal log.
 * Always shows reasons — no toggle required.
 */
export function PredictionEstimateSection({ rows }: { rows: RegionalPrediction[] }) {
  if (rows.length === 0) return null;

  return (
    <section id="estimate" className="mt-10 scroll-mt-8" aria-labelledby="estimate-heading">
      <h2 id="estimate-heading" className="font-display text-2xl text-ink">
        Our estimate
      </h2>

      <div className="mt-4 space-y-6">
        {rows.map((row) => (
          <div key={row.scope}>
            <p className="text-sm text-ink">
              {predictionEstimateTopic(row.scope)}
              <span className="text-muted"> · {row.score}%</span>
            </p>
            <ul className="mt-3 space-y-2">
              {row.reasons.map((reason) => (
                <li key={reason} className="flex gap-2 text-sm leading-5 text-muted">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" aria-hidden="true" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm leading-6 text-muted">Based on press signals, not an announcement.</p>

      <details className="mt-3 max-w-2xl">
        <summary className="tap-target cursor-pointer font-mono text-[11px] leading-none tracking-wide text-muted hover:text-ink">
          How we score this
        </summary>
        <p className="mt-3 text-sm leading-6 text-muted">{PREDICTION_METHODOLOGY_BLURB}</p>
      </details>
    </section>
  );
}
