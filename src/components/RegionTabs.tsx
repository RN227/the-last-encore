"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { regionHref, type BoardRegion } from "@/lib/board";

const REGIONS = [
  { id: "europe", label: "Europe" },
  { id: "us", label: "US" },
  { id: "asia", label: "Asia" },
] as const;

export function RegionTabs({ region }: { region: BoardRegion }) {
  const pathname = usePathname();
  const tablistRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLAnchorElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const updatePill = () => {
      const list = tablistRef.current;
      const tab = activeTabRef.current;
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
  }, [region, pathname]);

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
        if (item.id === "asia") {
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={false}
              disabled
              aria-disabled
              className="region-tab inline-flex items-baseline gap-2 font-mono text-[11px] uppercase tracking-[0.18em] cursor-default text-muted"
            >
              {item.label}
              <span className="text-[10px] tracking-[0.16em] text-copper">Upcoming</span>
            </button>
          );
        }

        const active = item.id === region;
        return (
          <Link
            key={item.id}
            ref={active ? activeTabRef : undefined}
            href={regionHref(pathname, item.id)}
            role="tab"
            aria-selected={active}
            className={`region-tab inline-flex items-baseline gap-2 font-mono text-[11px] uppercase tracking-[0.18em] ${
              active ? "text-[#0B0B0C]" : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
