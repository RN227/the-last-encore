import { statusLabel, type BoardRegion } from "@/lib/board";
import type { BandStatus } from "@/lib/schema";

const DOT: Record<BandStatus, string> = {
  touring: "bg-[#39C07C]",
  on_sale: "bg-[#39C07C]",
  rumour: "bg-amber",
  quiet: "bg-quiet",
};

export function StatusDot({ status, region = "europe" }: { status: BandStatus; region?: BoardRegion }) {
  const live = status === "touring" || status === "on_sale";
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
      <span className={`h-2 w-2 rounded-full ${DOT[status]} ${live ? "alive-pulse" : ""}`} aria-hidden="true" />
      {statusLabel(status, region)}
    </span>
  );
}
