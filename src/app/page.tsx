import { GigBoard } from "@/components/GigBoard";
import { RegionBoard } from "@/components/RegionBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { ARTISTS, showPendingPreview } from "@/lib/artists";
import { boardCards, formatMastheadKicker, formatScanTime, loadBoard } from "@/lib/board";

export default function HomePage() {
  const board = loadBoard();
  const cards = boardCards();
  const pending = ARTISTS.filter((artist) => artist.onboardingStatus === "pending_signoff").length;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <RegionBoard
        kicker={formatMastheadKicker(cards)}
        scannedAt={formatScanTime(board.scannedAt)}
        pendingBanner={
          showPendingPreview() && pending > 0 ? (
            <p className="mt-4 bg-surface px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-copper">
              Preview · {pending} acts awaiting owner sign-off
            </p>
          ) : null
        }
      >
        <GigBoard cards={cards} />
      </RegionBoard>
      <SiteFooter />
    </main>
  );
}
