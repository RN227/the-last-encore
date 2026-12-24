import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumArt } from "@/components/AlbumArt";
import { Countdown } from "@/components/Countdown";
import { SiteFooter } from "@/components/SiteFooter";
import { StatusDot } from "@/components/StatusDot";
import { ARTISTS, getArtistBySlug, isPubliclyListed, relatedArtists } from "@/lib/artists";
import { formatDisplayDate, getBandRecord } from "@/lib/board";

export function generateStaticParams() {
  return ARTISTS.filter(isPubliclyListed).map((artist) => ({ slug: artist.slug }));
}

function dateStatus(concert: { onSaleAt: string | null; soldOut: boolean }): string {
  if (concert.soldOut) return "Verified · Sold out";
  if (concert.onSaleAt) return "Verified · On Sale";
  return "Verified";
}

export default async function BandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) notFound();
  const record = getBandRecord(artist.id);
  if (!record) notFound();
  const related = relatedArtists(artist).filter(isPubliclyListed);
  const next = record.upcoming[0];

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <Link href="/" className="hover:text-ink">
          ENCORE
        </Link>
        <span className="mx-2">/</span>
        Dossier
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
          {artist.artwork.album ? (
            <p className="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-muted">{artist.artwork.album}</p>
          ) : null}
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
            {next ? (
              <a
                href={`/api/calendar?slug=${artist.slug}&id=${encodeURIComponent(next.id)}`}
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber"
              >
                Download .ics countdown
              </a>
            ) : null}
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
        <h2 className="font-display text-2xl text-ink">Cited status</h2>
        <p className="mt-3 text-base leading-7 text-muted">{record.verdict}</p>
        <ul className="mt-4 space-y-2">
          {record.citations.map((citation) => (
            <li key={`${citation.sourceUrl}-${citation.sourceName}`} className="text-sm">
              <a
                href={citation.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-ink underline decoration-[rgba(255,255,255,0.2)] underline-offset-4"
              >
                {citation.sourceName}
              </a>
              {citation.publishedAt ? (
                <span className="ml-2 font-mono text-xs text-muted">{citation.publishedAt.slice(0, 10)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">European dates</h2>
        {record.upcoming.length === 0 ? (
          <div className="mt-4 bg-surface p-5">
            <p className="text-muted">No verified European dates announced.</p>
            {record.lastPlayed ? (
              <div className="mt-4 text-sm leading-6 text-muted">
                <p className="font-mono text-ink">
                  Last EU · {formatDisplayDate(record.lastPlayed.date)} · {record.lastPlayed.countryCode}
                </p>
                <p>
                  {record.lastPlayed.venue}, {record.lastPlayed.city}
                </p>
                <p className="mt-2">{record.lastPlayed.note}</p>
                <a
                  href={record.lastPlayed.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-ink underline"
                >
                  {record.lastPlayed.sourceName}
                </a>
              </div>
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
          <div className="mt-4 hidden grid-cols-[130px_1fr_1.3fr_150px_auto] gap-3 border-b border-[rgba(255,255,255,0.07)] pb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:grid">
            <span>Date</span>
            <span>City</span>
            <span>Venue</span>
            <span>Status</span>
            <span>Link</span>
          </div>
          <ul className="divide-y divide-[rgba(255,255,255,0.07)]">
            {record.upcoming.map((concert) => (
              <li
                key={concert.id}
                className="grid gap-2 py-4 sm:grid-cols-[130px_1fr_1.3fr_150px_auto] sm:items-center sm:gap-3"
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
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  {dateStatus(concert)}
                </p>
                <div className="flex flex-wrap gap-4">
                  <a
                    href={concert.ticketUrl ?? artist.officialUrls.tourPage}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink"
                  >
                    Tickets
                  </a>
                  <a
                    href={`/api/calendar?slug=${artist.slug}&id=${encodeURIComponent(concert.id)}`}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber"
                  >
                    .ics
                  </a>
                </div>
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
            <div className="mt-3 text-sm leading-6 text-muted">
              <p className="font-mono text-ink">
                {formatDisplayDate(record.lastPlayed.date)} · {record.lastPlayed.countryCode}
              </p>
              <p>
                {record.lastPlayed.venue}, {record.lastPlayed.city}
              </p>
              <p className="mt-2">{record.lastPlayed.note}</p>
              <a
                href={record.lastPlayed.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-ink underline"
              >
                {record.lastPlayed.sourceName}
              </a>
            </div>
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
