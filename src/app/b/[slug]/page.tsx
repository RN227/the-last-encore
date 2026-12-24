import Link from "next/link";
import { notFound } from "next/navigation";
import { Countdown } from "@/components/Countdown";
import { ShareButton } from "@/components/ShareButton";
import { SiteFooter } from "@/components/SiteFooter";
import { CredibilityBadge, StatusBadge, WatchTag } from "@/components/StatusBadge";
import { getArtistBySlug, relatedArtists } from "@/lib/artists";
import { formatDisplayDate, getBandRecord } from "@/lib/board";

export default async function BandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist) notFound();
  const record = getBandRecord(artist.id);
  if (!record) notFound();
  const related = relatedArtists(artist);
  const topBreakdown = record.signals[0]?.breakdown;

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
        <Link href="/" className="hover:text-cream">
          ENCORE
        </Link>
        <span className="mx-2">/</span>
        Dossier
      </p>

      <header className="mt-4 border border-hairline bg-sleeve p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone">
              {artist.watchType === "reunion" ? "Reunion watch" : "Active watch"}
            </p>
            <h1 className="mt-2 font-display text-5xl leading-none text-cream sm:text-6xl">{artist.name}</h1>
          </div>
          <ShareButton />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge status={record.status} />
          <WatchTag reunion={artist.watchType === "reunion"} />
          {record.credibility !== null ? <CredibilityBadge score={record.credibility} /> : null}
        </div>

        {topBreakdown ? (
          <dl className="mt-5 grid grid-cols-2 gap-3 font-mono text-xs text-stone sm:grid-cols-4">
            <div>
              <dt>Base</dt>
              <dd className="text-cream">{topBreakdown.base}</dd>
            </div>
            <div>
              <dt>Boosts</dt>
              <dd className="text-cream">
                {topBreakdown.boosts.reduce((sum, item) => sum + item.delta, 0) || 0}
              </dd>
            </div>
            <div>
              <dt>Penalties</dt>
              <dd className="text-cream">
                {topBreakdown.penalties.reduce((sum, item) => sum + item.delta, 0) || 0}
              </dd>
            </div>
            <div>
              <dt>Corroboration</dt>
              <dd className="text-cream">+{topBreakdown.corroboration}</dd>
            </div>
          </dl>
        ) : null}

        {related.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/b/${item.slug}`}
                className="rounded-full border border-hairline px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-stone hover:text-cream"
              >
                {item.name}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <section className="mt-8">
        <h2 className="font-display text-2xl text-cream">Cited Status Read</h2>
        <p className="mt-3 text-base leading-7 text-stone">{record.verdict}</p>
        <ul className="mt-4 space-y-2">
          {record.citations.map((citation) => (
            <li key={`${citation.sourceUrl}-${citation.sourceName}`} className="text-sm">
              <a
                href={citation.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-cream underline decoration-hairline underline-offset-4 hover:text-gold"
              >
                {citation.sourceName}
              </a>
              {citation.publishedAt ? (
                <span className="ml-2 font-mono text-xs text-stone">{citation.publishedAt.slice(0, 10)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-cream">Upcoming European Dates</h2>
        {record.upcoming.length === 0 ? (
          <p className="mt-3 text-stone">No verified European dates announced.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[rgba(242,237,228,0.12)] border-y border-hairline">
            {record.upcoming.map((concert) => (
              <li key={concert.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-sm text-cream">
                    {formatDisplayDate(concert.date)} · {concert.countryCode}
                  </p>
                  <p className="mt-1 text-sm text-stone">
                    {concert.venue}, {concert.city}
                    {concert.soldOut ? " · Sold out" : ""}
                  </p>
                  {concert.onSaleAt ? <Countdown iso={concert.onSaleAt} label="On sale" /> : null}
                  <p className="mt-1 text-xs text-stone">
                    Source:{" "}
                    <a href={concert.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                      {concert.sourceName}
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {concert.ticketUrl ? (
                    <a
                      href={concert.ticketUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-sm border border-hairline px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-cream"
                    >
                      Tickets
                    </a>
                  ) : null}
                  <a
                    href={`/api/calendar?slug=${artist.slug}&id=${encodeURIComponent(concert.id)}`}
                    className="rounded-sm border border-gold/60 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-gold"
                  >
                    Add to Calendar
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-cream">Last Played in Europe</h2>
        {record.lastPlayed ? (
          <div className="mt-3 text-sm leading-6 text-stone">
            <p className="font-mono text-cream">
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
              className="mt-2 inline-block text-cream underline"
            >
              {record.lastPlayed.sourceName}
            </a>
          </div>
        ) : (
          <p className="mt-3 text-stone">No verified European appearance is on file.</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-cream">Signal Log</h2>
        {record.signals.length === 0 ? (
          <p className="mt-3 text-stone">No scored press signals in the latest scan.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {record.signals.map((signal) => (
              <li key={signal.id} className="border border-hairline bg-sleeve p-4">
                <div className="flex items-start justify-between gap-3">
                  <a
                    href={signal.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cream hover:text-gold"
                  >
                    {signal.title}
                  </a>
                  <CredibilityBadge score={signal.credibility} />
                </div>
                <p className="mt-2 font-mono text-xs text-stone">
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
