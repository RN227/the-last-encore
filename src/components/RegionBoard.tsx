"use client";

import { useState, type ReactNode } from "react";

const REGIONS = [
  { id: "europe", label: "Europe" },
  { id: "us", label: "US" },
  { id: "asia", label: "Asia" },
] as const;

type RegionId = (typeof REGIONS)[number]["id"];

export function RegionBoard({
  kicker,
  scannedAt,
  pendingBanner,
  children,
}: {
  kicker: string;
  scannedAt: string;
  pendingBanner?: ReactNode;
  children: ReactNode;
}) {
  const [region, setRegion] = useState<RegionId>("europe");

  return (
    <>
      <header className="border-t-2 border-[#F2EEE6] border-b border-b-[#26262B] pb-5 pt-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <h1 className="font-display text-[2.75rem] leading-none tracking-tight text-ink sm:text-5xl">Encore</h1>
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
                <span className="h-2 w-2 rounded-full bg-crimson" aria-hidden="true" />
                {kicker}
              </p>
            </div>
            <p className="mt-3 max-w-xl text-base text-muted">Classic rock tour & reunion board across the EU and UK.</p>
            <p className="mt-2 font-mono text-xs text-muted">Last scanned {scannedAt}</p>
            {pendingBanner}
          </div>

          <div
            className="flex flex-wrap items-baseline gap-x-5 gap-y-2 lg:justify-end lg:pt-3"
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
        </div>
      </header>

      <div className="pt-8">
        {region === "europe" ? (
          children
        ) : (
          <section className="rounded-xl border border-[#242429] bg-[#141417] px-5 py-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper">Milestone 1.1</p>
            <h2 className="mt-3 font-display text-3xl text-ink">
              {region === "us" ? "US" : "Asia"} tour tracking is next
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Encore currently watches verified European dates across the EU and UK. Upcoming{" "}
              {region === "us" ? "US" : "Asia"} tour tracking arrives in Milestone 1.1.
            </p>
          </section>
        )}
      </div>
    </>
  );
}
