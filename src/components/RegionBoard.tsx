"use client";

import { useState, type ReactNode } from "react";

const REGIONS = [
  { id: "europe", label: "Europe" },
  { id: "us", label: "US" },
  { id: "asia", label: "Asia" },
] as const;

type RegionId = (typeof REGIONS)[number]["id"];

export function RegionBoard({ header, children }: { header: ReactNode; children: ReactNode }) {
  const [region, setRegion] = useState<RegionId>("europe");

  return (
    <>
      <header className="pb-8">
        {header}
        <div
          className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-b border-[rgba(255,255,255,0.07)] pb-3"
          role="tablist"
          aria-label="Tour regions"
        >
          {REGIONS.map((item) => {
            const active = region === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRegion(item.id)}
                className={`inline-flex items-baseline gap-2 pb-0.5 font-mono text-[11px] uppercase tracking-[0.18em] ${
                  active ? "border-b border-ink text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                {item.id !== "europe" ? (
                  <span className="text-[10px] tracking-[0.16em] text-copper">Upcoming</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {region === "europe" ? (
        children
      ) : (
        <section className="bg-surface px-5 py-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper">Milestone 1.1</p>
          <h2 className="mt-3 font-display text-3xl text-ink">
            {region === "us" ? "US" : "Asia"} tour tracking is next
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Encore currently watches verified European dates across the EU, UK, Switzerland, and Norway.
            Upcoming {region === "us" ? "US" : "Asia"} tour tracking arrives in Milestone 1.1.
          </p>
        </section>
      )}
    </>
  );
}
