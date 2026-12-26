import { GigBoard } from "@/components/GigBoard";
import { JsonLd } from "@/components/JsonLd";
import { RegionBoard } from "@/components/RegionBoard";
import { SiteFooter } from "@/components/SiteFooter";
import { ARTISTS, showPendingPreview } from "@/lib/artists";
import { boardCards, formatMastheadKicker, parseBoardRegion } from "@/lib/board";
import { homepageJsonLd } from "@/lib/seo";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string | string[] }>;
}) {
  const region = parseBoardRegion((await searchParams).region);
  const cards = boardCards(region);
  const pending = ARTISTS.filter((artist) => artist.onboardingStatus === "pending_signoff").length;

  return (
    <main className="min-h-screen w-full overflow-x-hidden pb-8">
      <JsonLd data={homepageJsonLd()} />
      <RegionBoard
        kicker={formatMastheadKicker(cards)}
        region={region}
        pendingBanner={
          showPendingPreview() && pending > 0 ? (
            <p className="mt-4 bg-surface px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-copper">
              Preview · {pending} acts awaiting owner sign-off
            </p>
          ) : null
        }
      >
        <GigBoard cards={cards} region={region} />
      </RegionBoard>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <SiteFooter />
      </div>
    </main>
  );
}
