"use client";

import { useId, useState } from "react";
import {
  SIGNAL_LOG_DESCRIPTION,
  signalCountLabel,
  signalLogDefaultOpen,
  signalLogEmpty,
} from "@/lib/signal-log";
import type { Signal } from "@/lib/schema";

export function SignalLog({ signals, region = "europe" }: { signals: Signal[]; region?: "europe" | "us" }) {
  const panelId = useId();
  const [open, setOpen] = useState(() => signalLogDefaultOpen(signals.length));

  return (
    <section className="mt-10 overflow-hidden rounded-xl border border-[#242429] bg-[#141417]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <h2 className="font-display text-2xl text-ink">Signal log</h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A968E]">
          {signalCountLabel(signals.length)}
        </span>
        <span
          aria-hidden="true"
          className={`signal-log-chevron ml-auto text-[#9A968E] ${open ? "is-open" : ""}`}
        >
          ▾
        </span>
      </button>
      <div id={panelId} className="signal-log-panel" data-open={open ? "true" : "false"} inert={!open}>
        <div>
          <div className="border-t border-[#242429] px-5 pb-5 pt-4">
            <p className="text-sm leading-6 text-[#9A968E]">{SIGNAL_LOG_DESCRIPTION}</p>
            {signals.length === 0 ? (
              <p className="mt-4 text-sm leading-6 text-[#9A968E]">{signalLogEmpty(region)}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {signals.map((signal) => (
                  <li key={signal.id} className="bg-[#0B0B0C] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <a href={signal.sourceUrl} target="_blank" rel="noreferrer" className="text-ink hover:text-amber">
                        {signal.title}
                      </a>
                      <span className="font-mono text-xs text-[#9A968E]">{signal.credibility}/100</span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-[#9A968E]">
                      {signal.sourceName}
                      {signal.publishedAt ? ` · ${signal.publishedAt.slice(0, 10)}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
