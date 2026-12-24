"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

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
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<RegionId, HTMLButtonElement | null>>>({});
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const updatePill = () => {
      const list = tablistRef.current;
      const tab = tabRefs.current[region];
      if (!list || !tab) return;
      const listBox = list.getBoundingClientRect();
      const tabBox = tab.getBoundingClientRect();
      setPill({
        left: tabBox.left - listBox.left,
        width: tabBox.width,
        ready: true,
      });
    };

    updatePill();
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [region]);

  return (
    <>
      <div className="stage-marquee">
        <header className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-0 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="ds-rise font-display text-[3rem] italic leading-none tracking-tight text-[#F6F2EA] sm:text-[4.5rem]">
              Encore<span className="text-[#E89B4F]">.</span>
            </h1>
            <div className="ds-rise lg:max-w-sm lg:text-right" style={{ animationDelay: "70ms" }}>
              <p className="text-base text-[#F2EEE6]">Classic rock tour & reunion board</p>
              <p className="mt-1 text-sm leading-6 text-[#ABA69E]">
                Tracking live dates & rumours across the EU and UK.
              </p>
            </div>
          </div>

          <div
            className="ds-rise mt-8 flex flex-col gap-3 border-y border-[#24242A] py-4 sm:flex-row sm:items-center sm:justify-between"
            style={{ animationDelay: "140ms" }}
          >
            <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
              <span className="alive-pulse h-2 w-2 rounded-full bg-[#39C07C]" aria-hidden="true" />
              {kicker}
            </p>
            <div ref={tablistRef} className="region-tabs sm:justify-end" role="tablist" aria-label="Tour regions">
              <span
                className="region-tab-pill"
                aria-hidden="true"
                style={{
                  width: pill.width,
                  transform: `translateX(${pill.left}px)`,
                  opacity: pill.ready ? 1 : 0,
                }}
              />
              {REGIONS.map((item) => {
                const active = region === item.id;
                return (
                  <button
                    key={item.id}
                    ref={(node) => {
                      tabRefs.current[item.id] = node;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRegion(item.id)}
                    className={`region-tab inline-flex items-baseline gap-2 font-mono text-[11px] uppercase tracking-[0.18em] ${
                      active ? "text-[#0B0B0C]" : "text-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                    {item.id !== "europe" ? (
                      <span className={`text-[10px] tracking-[0.16em] ${active ? "text-[#8A5A28]" : "text-copper"}`}>
                        Upcoming
                      </span>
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
        <div key={region} className="tab-panel">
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
      </div>
    </>
  );
}
