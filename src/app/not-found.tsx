import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">The Last Encore</p>
      <h1 className="mt-4 font-display text-5xl text-ink">Band not found</h1>
      <p className="mt-4 text-muted">That act is not on the current board.</p>
      <Link href="/" className="mt-6 inline-block font-mono text-[11px] uppercase tracking-[0.16em] text-amber">
        Back to the board
      </Link>
      <SiteFooter />
    </main>
  );
}
