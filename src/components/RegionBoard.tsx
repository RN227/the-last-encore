import type { ReactNode } from "react";
import { RegionTabs } from "@/components/RegionTabs";
import type { BoardRegion } from "@/lib/board";

export function RegionBoard({
  kicker,
  region,
  pendingBanner,
  children,
}: {
  kicker: string;
  region: BoardRegion;
  pendingBanner?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="stage-marquee">
        <header className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-0 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <h1 className="ds-rise max-w-full font-display text-[2.35rem] italic leading-[0.95] tracking-tight text-[#F6F2EA] sm:text-[3.35rem] lg:whitespace-nowrap lg:text-[4.15rem]">
              The Last Encore<span className="text-[#E89B4F]">.</span>
            </h1>
            <div className="ds-rise lg:max-w-sm lg:text-right" style={{ animationDelay: "70ms" }}>
              <p className="text-base text-[#F2EEE6]">Before the amps go quiet.</p>
              <p className="mt-1 text-sm leading-6 text-[#ABA69E]">
                Live dates & reunion whispers for rock&apos;s last legends.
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
            <RegionTabs region={region} />
          </div>
          {pendingBanner}
        </header>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        <div key={region} className="tab-panel">
          {children}
        </div>
      </div>
    </>
  );
}
