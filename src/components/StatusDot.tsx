import { statusLabel, type BoardRegion } from "@/lib/board";
import type { BandStatus } from "@/lib/schema";

const DOT: Record<BandStatus, string> = {
  touring: "bg-live",
  on_sale: "bg-live",
  rumour: "bg-amber",
  quiet: "bg-quiet",
};

export function StatusDot({ status, region = "europe" }: { status: BandStatus; region?: BoardRegion }) {
  const live = status === "touring" || status === "on_sale";
  return (
    <span className="label-mono label-mono-wide inline-flex items-center gap-2 text-muted">
      <span className={`h-2 w-2 rounded-full ${DOT[status]} ${live ? "alive-pulse" : ""}`} aria-hidden="true" />
      {statusLabel(status, region)}
    </span>
  );
}
