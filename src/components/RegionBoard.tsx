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
  pendingBanner,
  children,
}: {
  kicker: string;
  pendingBanner?: ReactNode;
  children: ReactNode;
}) {
  const [region, setRegion] = useState<RegionId>("europe");

  return (
    <>
      <div className="stage-marquee">
        <header className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-0 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="font-display text-[3rem] italic leading-none tracking-tight text-[#F6F2EA] sm:text-[4.5rem]">
              Encore<span className="text-[#E89B4F]">.</span>
            </h1>
            <div className="lg:max-w-sm lg:text-right">
              <p className="text-base text-[#F2EEE6]">Classic rock tour & reunion board</p>
              <p className="mt-1 text-sm leading-6 text-[#ABA69E]">
                Tracking live dates & rumours across the EU and UK.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-y border-[#24242A] py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
              <span className="h-2 w-2 rounded-full bg-[#39C07C]" aria-hidden="true" />
              {kicker}
            </p>
            <div
              className="flex flex-wrap items-baseline gap-x-5 gap-y-2 sm:justify-end"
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
          {pendingBanner}
        </header>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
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
