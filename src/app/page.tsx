import { StatusBoard } from "@/components/StatusBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { boardCards, formatScanTime, loadBoard } from "@/lib/board";

export default function HomePage() {
  const board = loadBoard();
  const cards = boardCards();

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="border-b border-hairline pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-stone">Portfolio radar</p>
        <h1 className="mt-2 font-display text-5xl tracking-tight text-cream sm:text-6xl">ENCORE</h1>
        <p className="mt-3 max-w-xl text-base text-stone">
          European Tour & Reunion Radar · 9 Classic-Rock Legends
        </p>
        <p className="mt-4 font-mono text-xs text-stone">Last scanned {formatScanTime(board.scannedAt)}</p>
      </header>

      <div className="mt-6">
        <StatusBoard cards={cards} />
      </div>

      <SiteFooter />
    </main>
  );
}
