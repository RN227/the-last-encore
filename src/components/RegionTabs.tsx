"use client";

import { useLayoutEffect, useRef, useState } from "react";

const REGIONS = [
  { id: "europe", label: "Europe" },
  { id: "us", label: "US" },
  { id: "asia", label: "Asia" },
] as const;

export function RegionTabs() {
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
  );
}
