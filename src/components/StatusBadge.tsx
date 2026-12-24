import type { BandStatus } from "@/lib/schema";
import { statusLabel } from "@/lib/board";

const STYLES: Record<BandStatus, string> = {
  touring: "border-touring/70 bg-touring/15 text-touring",
  on_sale: "border-onsale/70 bg-onsale/15 text-onsale",
  rumour: "border-rumour/70 bg-rumour/15 text-rumour",
  quiet: "border-quiet/50 bg-quiet/10 text-stone",
};

export function StatusBadge({ status }: { status: BandStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] ${STYLES[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function WatchTag({ reunion }: { reunion: boolean }) {
  if (!reunion) {
    return (
      <span className="inline-flex items-center rounded-sm border border-hairline px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-stone">
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-sm border border-gold/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-gold">
      Reunion Watch
    </span>
  );
}

export function CredibilityBadge({ score }: { score: number }) {
  return (
    <span className="inline-flex items-center rounded-sm border border-hairline px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cream">
      {score}
      <span className="ml-1 text-stone">/100</span>
    </span>
  );
}
