import Link from "next/link";
import { AlbumArt } from "@/components/AlbumArt";
import { StatusDot } from "@/components/StatusDot";
import { formatDisplayDate, formatLastEuropeanCard } from "@/lib/board";
import type { Artist, BandRecord } from "@/lib/schema";

type Card = { artist: Artist; record: BandRecord };

function lastLine(record: BandRecord): string {
  if (record.lastPlayed) {
    return formatLastEuropeanCard(record.lastPlayed.date, record.lastPlayed.city);
  }
  return "Quiet";
}

export function GigBoard({ cards }: { cards: Card[] }) {
  const touring = cards.filter(({ record }) => record.status === "touring" || record.status === "on_sale");
  const quietActive = cards.filter(
    ({ artist, record }) => artist.watchType === "active" && record.status !== "touring" && record.status !== "on_sale",
  );
  const reunion = cards.filter(({ artist }) => artist.watchType === "reunion");

  return (
    <div className="space-y-14">
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl text-ink">On Tour in Europe</h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{touring.length} acts</p>
        </div>
        {touring.length === 0 ? (
          <p className="text-sm text-muted">No verified European dates are on the books right now.</p>
        ) : (
          <div className="space-y-4">
            {touring.map(({ artist, record }) => {
              const next = record.upcoming[0];
              return (
                <article key={artist.id} className="ticket-stub">
                  <div className="flex items-stretch">
                    <div className="h-[7.25rem] w-[7.25rem] shrink-0 self-center overflow-hidden sm:h-40 sm:w-40">
                      <AlbumArt
                        src={artist.artwork.squareUrl}
                        alt={`${artist.name} album cover`}
                        color={artist.artwork.dominantColor}
                      />
                    </div>
                    <div className="stub-body flex min-w-0 flex-1 flex-col justify-between gap-3 p-3 sm:gap-4 sm:p-5">
                      <div>
                        <StatusDot status={record.status} />
                        <h3 className="mt-2 font-display text-[1.7rem] leading-none text-ink sm:text-4xl">
                          <Link href={`/band/${artist.slug}`} className="hover:text-amber">
                            {artist.name}
                          </Link>
                        </h3>
                        {next ? (
                          <p className="mt-3 font-mono text-[11px] leading-5 text-ink sm:text-xs sm:leading-6">
                            {formatDisplayDate(next.date)} · {next.city}
                            <span className="mt-0.5 block text-muted">
                              {next.venue} · {next.countryCode}
                            </span>
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-[11px]">
                          {record.upcoming.length} EU dates
                        </p>
                        <Link
                          href={`/band/${artist.slug}`}
                          className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber sm:text-[11px]"
                        >
                          Open dossier
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <SquareSection title="Quiet · Active Watch" cards={quietActive} />
      <SquareSection title="Reunion Watch" cards={reunion} />
    </div>
  );
}

function SquareSection({ title, cards }: { title: string; cards: Card[] }) {
  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-4 border-t border-[rgba(255,255,255,0.07)] pt-8">
        <h2 className="font-display text-3xl text-ink">{title}</h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{cards.length} acts</p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {cards.map(({ artist, record }) => (
          <Link key={artist.id} href={`/band/${artist.slug}`} className="group block">
            <div className="aspect-square w-full overflow-hidden">
              <AlbumArt
                src={artist.artwork.squareUrl}
                alt={`${artist.name} album cover`}
                color={artist.artwork.dominantColor}
              />
            </div>
            <h3 className="mt-3 font-display text-2xl leading-none text-ink group-hover:text-amber">{artist.name}</h3>
            <div className="mt-2">
              <StatusDot status={record.status} />
            </div>
            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">
              {record.status === "quiet" ? lastLine(record) : record.verdict}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
