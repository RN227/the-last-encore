import { predictionEstimateLine, type RegionalPrediction } from "@/lib/prediction";

function regionHeading(scope: RegionalPrediction["scope"]): string {
  if (scope === "global") return "Reunion";
  if (scope === "us") return "US";
  return "Europe";
}

/**
 * Quiet, secondary estimate for quiet / reunion band pages.
 * Place near the signal log — not in the headline block.
 */
export function PredictionEstimate({ rows }: { rows: RegionalPrediction[] }) {
  if (rows.length === 0) return null;

  return (
    <section aria-label="Comeback estimate">
      <div className="space-y-1 font-mono text-xs leading-5 text-muted sm:text-sm sm:leading-6">
        {rows.map((row) => (
          <p key={row.scope}>{predictionEstimateLine(row.score, row.scope)}</p>
        ))}
      </div>

      <details className="mt-2 max-w-2xl">
        <summary className="tap-target cursor-pointer font-mono text-[11px] leading-none tracking-wide text-muted hover:text-ink">
          Why?
        </summary>
        <div className="mt-3 space-y-4 border-t border-hairline pt-3">
          {rows.map((row) => (
            <div key={`${row.scope}-reasons`}>
              {rows.length > 1 ? (
                <p className="label-mono mb-2 text-muted">{regionHeading(row.scope)}</p>
              ) : null}
              <ul className="space-y-2">
                {row.reasons.map((reason) => (
                  <li key={reason} className="flex gap-2 text-sm leading-5 text-muted">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" aria-hidden="true" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-sm leading-6 text-muted">Based on press signals, not an announcement.</p>
          <p className="text-sm leading-6 text-muted">
            <a href="#how-we-score" className="tap-link underline decoration-hairline underline-offset-4 hover:text-ink">
              How we score this
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}
