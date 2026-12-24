import { GigBoard } from "@/components/GigBoard";
import { RegionBoard } from "@/components/RegionBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { ARTISTS, showPendingPreview } from "@/lib/artists";
import { boardCards, formatScanTime, loadBoard } from "@/lib/board";

export default function HomePage() {
  const board = loadBoard();
  const cards = boardCards();
  const pending = ARTISTS.filter((artist) => artist.onboardingStatus === "pending_signoff").length;

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <RegionBoard
        header={
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-muted">Europe classic-rock gig board</p>
            <h1 className="mt-3 font-display text-6xl tracking-tight text-ink sm:text-7xl">ENCORE</h1>
            <p className="mt-4 max-w-xl text-base text-muted">
              On tour, quiet, and reunion watch across the EU, UK, Switzerland, and Norway.
            </p>
            <p className="mt-4 font-mono text-xs text-muted">Last scanned {formatScanTime(board.scannedAt)}</p>
            {showPendingPreview() && pending > 0 ? (
              <p className="mt-4 bg-surface px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-copper">
                Preview · {pending} acts awaiting owner sign-off
              </p>
            ) : null}
          </>
        }
      >
        <GigBoard cards={cards} />
      </RegionBoard>
      <SiteFooter />
    </main>
  );
}
