import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumArt } from "@/components/AlbumArt";
import { Countdown } from "@/components/Countdown";
import { JsonLd } from "@/components/JsonLd";
import { QuickAnswers } from "@/components/QuickAnswers";
import { RegionTabs } from "@/components/RegionTabs";
import { SignalLog } from "@/components/SignalLog";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusDot } from "@/components/StatusDot";
import { ARTISTS, getArtistBySlug, isPubliclyListed, relatedArtists } from "@/lib/artists";
import {
  datesForRegion,
  datesSectionTitle,
  formatDisplayDate,
  getBandRecord,
  lastPlayedHeading,
  lastShowForRegion,
  missingLastShowCopy,
  nextDateLabel,
  otherRegionJump,
  parseBoardRegion,
  quietDatesCopy,
  regionHref,
  statusForRegion,
} from "@/lib/board";
import { bandFaqItems, bandPageJsonLd, bandPageMetadata } from "@/lib/seo";
import type { LastPlayed, LastUsShow } from "@/lib/schema";

export function generateStaticParams() {
  return ARTISTS.filter(isPubliclyListed).map((artist) => ({ slug: artist.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) {
    return { title: "Band not found · The Last Encore" };
  }
  const record = getBandRecord(artist.id);
  if (!record) {
    return { title: "Band not found · The Last Encore" };
  }
  return bandPageMetadata(artist, record);
}

function dateStatus(concert: { onSaleAt: string | null; soldOut: boolean; onSale?: boolean }): string {
  if (concert.soldOut) return "Verified · Sold out";
  if (concert.onSale || concert.onSaleAt) return "Verified · On Sale";
  return "Verified";
}

function LastShow({ show }: { show: LastPlayed | LastUsShow }) {
  return (
    <div className="mt-4 text-sm leading-6 text-muted">
      <p className="font-mono text-ink">
        {formatDisplayDate(show.date)} · {show.venue}
      </p>
      <p>
        {show.city}, {show.country}
      </p>
      <p className="mt-2">{show.note}</p>
      <a
        href={show.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-ink underline decoration-[rgba(255,255,255,0.2)] underline-offset-4"
      >
        {show.sourceName}
      </a>
    </div>
  );
}

export default async function BandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ region?: string | string[] }>;
}) {
  const { slug } = await params;
  const region = parseBoardRegion((await searchParams).region);
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) notFound();
  const record = getBandRecord(artist.id);
  if (!record) notFound();
  const related = relatedArtists(artist).filter(isPubliclyListed);
  const dates = datesForRegion(record, region);
  const status = statusForRegion(artist, record, region);
  const next = dates[0];
  const datesTitle = datesSectionTitle(artist.id, status, region);
  const jump = dates.length === 0 ? otherRegionJump(record, region) : null;
  const lastShow = lastShowForRegion(record, region);
  const faqItems = bandFaqItems(artist, record);

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <JsonLd data={bandPageJsonLd(artist, record)} />
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <Link href={regionHref("/", region)} className="hover:text-ink">
          The Last Encore
        </Link>
        <span className="mx-2">/</span>
        {artist.name}
      </p>

      <header className="mt-6 grid gap-6 sm:grid-cols-[180px_1fr] sm:items-end">
        <div className="aspect-[16/10] w-full max-w-xs overflow-hidden sm:max-w-none">
          <AlbumArt
            src={artist.artwork.squareUrl}
            alt={`${artist.name} artist photo`}
            color={artist.artwork.dominantColor}
            loading="eager"
          />
        </div>
        <div>
          <StatusDot status={status} region={region} />
          <h1 className="mt-3 font-display text-5xl leading-none text-ink sm:text-6xl">{artist.name}</h1>
          {next ? (
            <div className="mt-3">
              <Countdown iso={`${next.date}T00:00:00Z`} label={nextDateLabel(region)} />
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={artist.officialUrls.site}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink underline decoration-[rgba(255,255,255,0.2)] underline-offset-4"
            >
              Official site
            </a>
            <a
              href={artist.officialUrls.tourPage}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink underline decoration-[rgba(255,255,255,0.2)] underline-offset-4"
            >
              Tour page
            </a>
          </div>
          {related.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={regionHref(`/band/${item.slug}`, region)}
                  className="bg-surface px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted hover:text-ink"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <section className="mt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-2xl text-ink">{datesTitle}</h2>
          <RegionTabs region={region} />
        </div>
        {dates.length === 0 ? (
          <div className="mt-4 bg-surface p-5">
            <p className="text-muted">{quietDatesCopy(region)}</p>
            {jump ? (
              <Link
                href={regionHref(`/band/${artist.slug}`, jump.region)}
                className="mt-3 inline-block text-sm text-amber underline decoration-[rgba(232,155,79,0.35)] underline-offset-4"
              >
                {jump.label}
              </Link>
            ) : null}
            {lastShow ? (
              <LastShow show={lastShow} />
            ) : (
              <p className="mt-3 text-sm text-muted">{missingLastShowCopy(region)}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={artist.officialUrls.site} className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber">
                Official site
              </a>
              <a
                href={artist.officialUrls.tourPage}
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber"
              >
                Tour page
              </a>
            </div>
          </div>
        ) : (
          <>
          <div className="mt-4 hidden grid-cols-[120px_minmax(0,1fr)_minmax(0,1.3fr)_minmax(12.5rem,auto)_4.5rem] gap-3 border-b border-[rgba(255,255,255,0.07)] pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:grid">
            <span>Date</span>
            <span>City</span>
            <span>Venue</span>
            <span>Status</span>
            <span className="text-right">Link</span>
          </div>
          <ul className="divide-y divide-[rgba(255,255,255,0.07)]">
            {dates.map((concert) => (
              <li
                key={concert.id}
                className="grid gap-2 py-4 sm:grid-cols-[120px_minmax(0,1fr)_minmax(0,1.3fr)_minmax(12.5rem,auto)_4.5rem] sm:items-center sm:gap-3"
              >
                <p className="font-mono text-sm text-ink">{formatDisplayDate(concert.date)}</p>
                <p className="text-sm text-ink">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted sm:hidden">City</span>
                  {concert.city}
                </p>
                <p className="text-sm text-ink">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted sm:hidden">Venue</span>
                  {concert.venue}
                  {concert.tourName ? (
                    <span className="mt-0.5 block text-xs text-muted">{concert.tourName}</span>
                  ) : null}
                </p>
                <p className="whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  {dateStatus(concert)}
                </p>
                <a
                  href={concert.ticketUrl ?? artist.officialUrls.tourPage}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink sm:justify-self-end sm:text-right"
                >
                  Tickets
                </a>
              </li>
            ))}
          </ul>
          </>
        )}
      </section>

      {dates.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-2xl text-ink">{lastPlayedHeading(region)}</h2>
          {lastShow ? (
            <LastShow show={lastShow} />
          ) : (
            <p className="mt-3 text-muted">{missingLastShowCopy(region)}</p>
          )}
        </section>
      ) : null}

      <SignalLog signals={record.signals} region={region} />

      <QuickAnswers items={faqItems} />

      <p className="mt-10 text-xs text-[#9A968E]">
        <a
          href={artist.artwork.imageCreditUrl}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-[rgba(255,255,255,0.16)] underline-offset-4 hover:text-ink"
        >
          {artist.artwork.imageCredit}
        </a>
      </p>

      <SiteFooter />
    </main>
  );
}
