import { statusLabel } from "@/lib/board";
import type { BandStatus } from "@/lib/schema";

const DOT: Record<BandStatus, string> = {
  touring: "bg-crimson",
  on_sale: "bg-crimson",
  rumour: "bg-amber",
  quiet: "bg-quiet",
};

export function StatusDot({ status }: { status: BandStatus }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
      <span className={`h-2 w-2 rounded-full ${DOT[status]}`} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}
