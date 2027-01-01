import type { ReactNode } from "react";
import { AlbumArt } from "@/components/AlbumArt";
import { PREDICTION_METHODOLOGY_BLURB } from "@/lib/prediction";
import { buildLabActs, chipLabel, factorRows, type LabAct, type LabScoreCell } from "./lab-data";

function ReasonList({ reasons }: { reasons: string[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {reasons.map((reason) => (
        <li key={reason} className="flex gap-2 text-sm leading-5 text-muted">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber" aria-hidden="true" />
          <span>{reason}</span>
        </li>
      ))}
    </ul>
  );
}

function EstimateDisclosure() {
  return (
    <div className="mt-4 border-t border-hairline pt-3">
      <p className="label-mono text-muted">Our estimate from press signals, not an announcement.</p>
      <details className="mt-2">
        <summary className="tap-target label-mono cursor-pointer text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber">
          How we score this
        </summary>
        <p className="mt-2 text-sm leading-6 text-muted">{PREDICTION_METHODOLOGY_BLURB}</p>
      </details>
    </div>
  );
}

function HeroHeader({ act, children }: { act: LabAct; children: ReactNode }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="relative min-h-[280px] overflow-hidden sm:min-h-[340px] lg:min-h-full">
          <AlbumArt
            src={act.artworkUrl}
            alt={`${act.name} artist photo`}
            color={act.artworkColor}
            loading="eager"
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <p className="label-mono text-ink/80">{act.statusLabel}</p>
            <h3 className="mt-2 font-display text-4xl leading-none text-ink sm:text-5xl">{act.name}</h3>
          </div>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </article>
  );
}

function BoardCardShell({ act, children }: { act: LabAct; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-canvas p-3">
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md">
        <AlbumArt src={act.artworkUrl} alt="" color={act.artworkColor} />
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="font-display text-xl leading-none text-ink">{act.name}</h4>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

function Meter({ score }: { score: number }) {
  const filled = score <= 0 ? 0 : Math.max(1, Math.min(10, Math.ceil(score / 10)));
  return (
    <div className="mt-3 flex gap-1" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => (
        <span
          key={index}
          className={`h-2 flex-1 rounded-sm ${index < filled ? "bg-amber" : "bg-border"}`}
        />
      ))}
    </div>
  );
}

function ThinBar({ score }: { score: number }) {
  return (
    <div className="mt-3 h-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
      <div className="h-full rounded-full bg-amber transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${score}%` }} />
    </div>
  );
}

function StubScoreBlock({ cell }: { cell: Extract<LabScoreCell, { kind: "score" }> }) {
  return (
    <div className="rounded-xl border border-dashed border-amber/40 bg-elevated/80 px-4 py-4">
      <p className="label-mono text-amber">{cell.questionLabel}</p>
      <p className="mt-3 font-display text-5xl leading-none text-amber">{cell.score}%</p>
      <Meter score={cell.score} />
      <ReasonList reasons={cell.reasons} />
    </div>
  );
}

function OnTourBlock({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-border bg-elevated px-4 py-4">
      <p className="label-mono text-live">{label}</p>
      <p className="mt-3 font-display text-3xl leading-none text-ink">On tour</p>
      <p className="mt-2 text-sm text-muted">Verified dates are already on the board for this region.</p>
    </div>
  );
}

/** A — Ticket-stub card with amber % and 10-segment meter */
export function DirectionTicketStub({ acts }: { acts: LabAct[] }) {
  return (
    <div className="space-y-8">
      {acts.map((act) => (
        <div key={`stub-${act.id}`} className="space-y-4">
          <HeroHeader act={act}>
            <div className="space-y-3">
              {act.cells.map((cell) =>
                cell.kind === "on_tour" ? (
                  <OnTourBlock key={`${act.id}-${cell.regionKey}`} label={`${cell.regionLabel} region`} />
                ) : (
                  <StubScoreBlock key={`${act.id}-${cell.regionKey}`} cell={cell} />
                ),
              )}
              <EstimateDisclosure />
            </div>
          </HeroHeader>
          <BoardCardShell act={act}>
            <div className="flex flex-wrap gap-2">
              {act.cells.map((cell) => (
                <span
                  key={`stub-chip-${act.id}-${cell.regionKey}`}
                  className={`label-mono rounded-md border px-2 py-2 ${
                    cell.kind === "on_tour"
                      ? "border-live/40 text-live"
                      : "border-amber/40 bg-amber/10 text-amber"
                  }`}
                >
                  {chipLabel(cell)}
                </span>
              ))}
            </div>
          </BoardCardShell>
        </div>
      ))}
    </div>
  );
}

function ReceiptBlock({ cell }: { cell: Extract<LabScoreCell, { kind: "score" }> }) {
  const factors = factorRows(cell);
  return (
    <div className="rounded-xl border border-border bg-elevated px-4 py-4 font-mono">
      <p className="label-mono text-muted">{cell.questionLabel}</p>
      <p className="mt-3 font-display text-5xl leading-none text-ink">{cell.score}%</p>
      <ThinBar score={cell.score} />
      <ul className="mt-4 space-y-2 border-t border-dashed border-hairline pt-3">
        {factors.map((factor) => (
          <li key={factor.label} className="grid grid-cols-[1fr_auto] gap-3 text-sm">
            <div>
              <p className="text-ink">{factor.label}</p>
              <p className="text-xs text-muted">{factor.detail}</p>
            </div>
            <p
              className={
                factor.tone === "up" ? "text-live" : factor.tone === "down" ? "text-crimson" : "text-muted"
              }
            >
              {factor.delta > 0 ? `+${factor.delta}` : factor.delta}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-hairline pt-3">
        <p className="label-mono mb-2 text-muted">Why</p>
        <ReasonList reasons={cell.reasons} />
      </div>
    </div>
  );
}

/** B — Receipt breakdown with signed factor rows */
export function DirectionReceipt({ acts }: { acts: LabAct[] }) {
  return (
    <div className="space-y-8">
      {acts.map((act) => (
        <div key={`receipt-${act.id}`} className="space-y-4">
          <HeroHeader act={act}>
            <div className="space-y-3">
              {act.cells.map((cell) =>
                cell.kind === "on_tour" ? (
                  <OnTourBlock key={`${act.id}-${cell.regionKey}`} label={`${cell.regionLabel} region`} />
                ) : (
                  <ReceiptBlock key={`${act.id}-${cell.regionKey}`} cell={cell} />
                ),
              )}
              <EstimateDisclosure />
            </div>
          </HeroHeader>
          <BoardCardShell act={act}>
            <div className="flex flex-wrap gap-2">
              {act.cells.map((cell) => (
                <span
                  key={`receipt-chip-${act.id}-${cell.regionKey}`}
                  className={`label-mono rounded-full border px-3 py-2 ${
                    cell.kind === "on_tour" ? "border-live/35 text-live" : "border-border text-ink"
                  }`}
                >
                  {chipLabel(cell)}
                </span>
              ))}
            </div>
          </BoardCardShell>
        </div>
      ))}
    </div>
  );
}

function ScoreboardCell({ cell }: { cell: LabScoreCell }) {
  if (cell.kind === "on_tour") {
    return (
      <div className="rounded-lg border border-border bg-canvas px-3 py-4 text-center">
        <p className="label-mono text-live">{cell.regionLabel}</p>
        <p className="mt-3 font-display text-3xl leading-none text-ink">On tour</p>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border bg-canvas px-3 py-4 text-center">
      <p className="label-mono text-amber">{cell.regionLabel}</p>
      <p className="mt-3 font-display text-5xl leading-none text-ink">{cell.score}%</p>
      <p className="mt-2 text-xs leading-4 text-muted">{cell.questionLabel}</p>
      <div className="mt-3 text-left">
        <ReasonList reasons={cell.reasons} />
      </div>
    </div>
  );
}

/** C — Marquee scoreboard with side-by-side EU/US (or one reunion cell) */
export function DirectionMarquee({ acts }: { acts: LabAct[] }) {
  return (
    <div className="space-y-8">
      {acts.map((act) => (
        <div key={`marquee-${act.id}`} className="space-y-4">
          <HeroHeader act={act}>
            <div>
              <div className={`grid gap-3 ${act.cells.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"}`}>
                {act.cells.map((cell) => (
                  <ScoreboardCell key={`${act.id}-${cell.regionKey}`} cell={cell} />
                ))}
              </div>
              <EstimateDisclosure />
            </div>
          </HeroHeader>
          <BoardCardShell act={act}>
            <div className="grid grid-cols-2 gap-2">
              {act.cells.map((cell) => (
                <div
                  key={`marquee-chip-${act.id}-${cell.regionKey}`}
                  className="rounded-md border border-border bg-elevated px-2 py-2 text-center"
                >
                  <p className="label-mono text-muted">{cell.regionLabel}</p>
                  <p className={`mt-1 font-display text-xl leading-none ${cell.kind === "on_tour" ? "text-live" : "text-amber"}`}>
                    {cell.kind === "on_tour" ? "On tour" : `${cell.score}%`}
                  </p>
                </div>
              ))}
            </div>
          </BoardCardShell>
        </div>
      ))}
    </div>
  );
}

export function LabPredictionsPage() {
  const acts = buildLabActs();
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6">
      <p className="label-mono text-amber">Lab · Predictions UI · noindex</p>
      <h1 className="mt-3 font-display text-4xl leading-none text-ink sm:text-5xl">Three directions</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Production band pages and board cards are unchanged. Pick a direction; scoring logic stays as shipped on this PR.
      </p>

      <section className="mt-10 space-y-4">
        <div>
          <h2 className="font-display text-3xl text-ink">A · Ticket stub</h2>
          <p className="mt-1 text-sm text-muted">
            Dashed amber stub card, oversized % line, 10-segment meter, reason rows.
          </p>
        </div>
        <DirectionTicketStub acts={acts} />
      </section>

      <section className="mt-14 space-y-4">
        <div>
          <h2 className="font-display text-3xl text-ink">B · Receipt breakdown</h2>
          <p className="mt-1 text-sm text-muted">
            Big % plus thin bar; each formula factor as a signed row (up / down / flat).
          </p>
        </div>
        <DirectionReceipt acts={acts} />
      </section>

      <section className="mt-14 space-y-4">
        <div>
          <h2 className="font-display text-3xl text-ink">C · Marquee scoreboard</h2>
          <p className="mt-1 text-sm text-muted">
            Europe and US as side-by-side scoreboard cells (one cell for reunion); reasons under each.
          </p>
        </div>
        <DirectionMarquee acts={acts} />
      </section>
    </main>
  );
}
