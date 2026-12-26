import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <p className="label-mono label-mono-wide text-muted">The Last Encore</p>
      <h1 className="mt-4 font-display text-5xl text-ink">Band not found</h1>
      <p className="mt-4 text-muted">That act is not on the current board.</p>
      <Link href="/" className="tap-link label-mono label-mono-wide mt-6 text-amber">
        Back to the board
      </Link>
      <SiteFooter />
    </main>
  );
}
