"use client";

import { useId, useState } from "react";
import {
  SIGNAL_LOG_DESCRIPTION,
  signalCountLabel,
  signalDisplayDate,
  signalLogDefaultOpen,
  signalLogEmpty,
  sortSignalsForLog,
} from "@/lib/signal-log";
import type { Signal } from "@/lib/schema";

export function SignalLog({ signals, region = "europe" }: { signals: Signal[]; region?: "europe" | "us" }) {
  const panelId = useId();
  const [open, setOpen] = useState(() => signalLogDefaultOpen(signals.length));
  const ordered = sortSignalsForLog(signals);

  return (
    <section className="mt-10 overflow-hidden rounded-xl border border-border bg-surface">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <h2 className="font-display text-2xl text-ink">Signal log</h2>
        <span className="label-mono text-muted">{signalCountLabel(signals.length)}</span>
        <span aria-hidden="true" className={`signal-log-chevron ml-auto text-muted ${open ? "is-open" : ""}`}>
          ▾
        </span>
      </button>
      <div id={panelId} className="signal-log-panel" data-open={open ? "true" : "false"} inert={!open}>
        <div>
          <div className="border-t border-border px-5 pb-5 pt-4">
            <p className="text-sm leading-6 text-muted">{SIGNAL_LOG_DESCRIPTION}</p>
            {ordered.length === 0 ? (
              <p className="mt-4 text-sm leading-6 text-muted">{signalLogEmpty(region)}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {ordered.map((signal) => {
                  const displayDate = signalDisplayDate(signal.publishedAt);
                  return (
                    <li key={signal.id} className="rounded-md bg-canvas p-4">
                      <div className="flex items-start justify-between gap-3">
                        <a href={signal.sourceUrl} target="_blank" rel="noreferrer" className="text-ink hover:text-amber">
                          {signal.title}
                        </a>
                        <span className="font-mono text-xs text-muted">{signal.credibility}/100</span>
                      </div>
                      <p className="mt-2 font-mono text-xs text-muted">
                        {signal.sourceName}
                        {displayDate ? ` · ${displayDate}` : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
