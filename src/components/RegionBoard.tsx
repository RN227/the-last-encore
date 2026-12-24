"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const REGIONS = [
  { id: "europe", label: "Europe" },
  { id: "us", label: "US" },
  { id: "asia", label: "Asia" },
] as const;

export function RegionBoard({
  kicker,
  pendingBanner,
  children,
}: {
  kicker: string;
  pendingBanner?: ReactNode;
  children: ReactNode;
}) {
  const tablistRef = useRef<HTMLDivElement>(null);
  const europeTabRef = useRef<HTMLButtonElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const updatePill = () => {
      const list = tablistRef.current;
      const tab = europeTabRef.current;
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
  }, []);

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
                const active = item.id === "europe";
                return (
                  <button
                    key={item.id}
                    ref={active ? europeTabRef : undefined}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={!active}
                    aria-disabled={!active}
                    className={`region-tab inline-flex items-baseline gap-2 font-mono text-[11px] uppercase tracking-[0.18em] ${
                      active ? "text-[#0B0B0C]" : "cursor-default text-muted"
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
        <div className="tab-panel">{children}</div>
      </div>
    </>
  );
}
