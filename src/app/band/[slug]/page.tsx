import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumArt } from "@/components/AlbumArt";
import { Countdown } from "@/components/Countdown";
import { RegionTabs } from "@/components/RegionTabs";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusDot } from "@/components/StatusDot";
import { ARTISTS, getArtistBySlug, isPubliclyListed, relatedArtists } from "@/lib/artists";
import { datesSectionTitle, formatDisplayDate, getBandRecord } from "@/lib/board";
import type { LastPlayed } from "@/lib/schema";

export function generateStaticParams() {
  return ARTISTS.filter(isPubliclyListed).map((artist) => ({ slug: artist.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) {
    return { title: "Band not found · Encore" };
  }
  return {
    title: `${artist.name} · Encore`,
    description: `European tour dates for ${artist.name}.`,
  };
}

function dateStatus(concert: { onSaleAt: string | null; soldOut: boolean }): string {
  if (concert.soldOut) return "Verified · Sold out";
  if (concert.onSaleAt) return "Verified · On Sale";
  return "Verified";
}

function LastEuropeanShow({ lastPlayed }: { lastPlayed: LastPlayed }) {
  return (
    <div className="mt-4 text-sm leading-6 text-muted">
      <p className="font-mono text-ink">
        {formatDisplayDate(lastPlayed.date)} · {lastPlayed.venue}
      </p>
      <p>
        {lastPlayed.city}, {lastPlayed.country}
      </p>
      <p className="mt-2">{lastPlayed.note}</p>
      <a
        href={lastPlayed.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-ink underline decoration-[rgba(255,255,255,0.2)] underline-offset-4"
      >
        {lastPlayed.sourceName}
      </a>
    </div>
  );
}

export default async function BandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) notFound();
  const record = getBandRecord(artist.id);
  if (!record) notFound();
  const related = relatedArtists(artist).filter(isPubliclyListed);
  const next = record.upcoming[0];
  const datesTitle = datesSectionTitle(artist.id, record.status);

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <Link href="/" className="hover:text-ink">
          ENCORE
        </Link>
        <span className="mx-2">/</span>
        {artist.name}
      </p>

      <header className="mt-6 grid gap-6 sm:grid-cols-[180px_1fr] sm:items-end">
        <div className="aspect-square w-40 overflow-hidden sm:w-full">
          <AlbumArt
            src={artist.artwork.squareUrl}
            alt={`${artist.name} album cover`}
            color={artist.artwork.dominantColor}
          />
        </div>
        <div>
          <StatusDot status={record.status} />
          <h1 className="mt-3 font-display text-5xl leading-none text-ink sm:text-6xl">{artist.name}</h1>
          {next ? (
            <div className="mt-3">
              <Countdown iso={`${next.date}T00:00:00Z`} label="Next EU date" />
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
                  href={`/band/${item.slug}`}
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
          <RegionTabs />
        </div>
        {record.upcoming.length === 0 ? (
          <div className="mt-4 bg-surface p-5">
            <p className="text-muted">No verified European dates announced.</p>
            {record.lastPlayed ? (
              <LastEuropeanShow lastPlayed={record.lastPlayed} />
            ) : (
              <p className="mt-3 text-sm text-muted">No verified European appearance is on file.</p>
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
            {record.upcoming.map((concert) => (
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

      {record.upcoming.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-2xl text-ink">Last played in Europe</h2>
          {record.lastPlayed ? (
            <LastEuropeanShow lastPlayed={record.lastPlayed} />
          ) : (
            <p className="mt-3 text-muted">No verified European appearance is on file.</p>
          )}
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Signal log</h2>
        {record.signals.length === 0 ? (
          <p className="mt-3 text-muted">No scored press signals in the latest scan.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {record.signals.map((signal) => (
              <li key={signal.id} className="bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <a href={signal.sourceUrl} target="_blank" rel="noreferrer" className="text-ink hover:text-amber">
                    {signal.title}
                  </a>
                  <span className="font-mono text-xs text-muted">{signal.credibility}/100</span>
                </div>
                <p className="mt-2 font-mono text-xs text-muted">
                  {signal.sourceName}
                  {signal.publishedAt ? ` · ${signal.publishedAt.slice(0, 10)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
