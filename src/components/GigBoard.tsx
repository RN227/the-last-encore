import Link from "next/link";
import { AlbumArt } from "@/components/AlbumArt";
import { formatDisplayDate, formatLastEuropeanCard, formatUpcomingDateCount } from "@/lib/board";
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
    <div className="space-y-12">
      <section className="ds-rise" style={{ animationDelay: "210ms" }}>
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl text-ink">On Tour</h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{touring.length} acts</p>
        </div>
        {touring.length === 0 ? (
          <p className="text-sm text-muted">No verified European dates are on the books right now.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {touring.map(({ artist, record }, index) => {
              const next = record.upcoming[0];
              return (
                <Link
                  key={artist.id}
                  href={`/band/${artist.slug}`}
                  className="board-card ds-rise group block overflow-hidden rounded-xl border border-[#242429] bg-[#141417]"
                  style={{ animationDelay: `${280 + index * 70}ms` }}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <AlbumArt
                      src={artist.artwork.squareUrl}
                      alt={`${artist.name} artist photo`}
                      color={artist.artwork.dominantColor}
                      loading="eager"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-ink backdrop-blur-sm">
                      <span className="alive-pulse h-1.5 w-1.5 rounded-full bg-[#39C07C]" aria-hidden="true" />
                      On tour
                    </span>
                  </div>
                  <div className="px-4 pb-4 pt-4">
                    <h3 className="font-display text-[1.7rem] leading-none text-ink group-hover:text-amber">
                      {artist.name}
                    </h3>
                    <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#E89B4F]">Up next</p>
                    {next ? (
                      <p className="mt-1.5 font-mono text-sm leading-5 text-ink">
                        {formatDisplayDate(next.date)} · {next.city}
                        <span className="mt-0.5 block text-muted">
                          {next.venue} · {next.countryCode}
                        </span>
                      </p>
                    ) : null}
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#242429] pt-3">
                      <p className="font-mono text-[11px] text-muted">{formatUpcomingDateCount(record.upcoming)}</p>
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber">
                        View tour <span className="card-arrow">→</span>
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <WatchSection
        title="Quiet · Active Watch"
        cards={quietActive}
        tone="quiet"
        columns="lg:grid-cols-4"
        delayMs={490}
      />
      <WatchSection title="Reunion Watch" cards={reunion} tone="reunion" columns="lg:grid-cols-3" delayMs={560} />
    </div>
  );
}

function WatchSection({
  title,
  cards,
  tone,
  columns,
  delayMs,
}: {
  title: string;
  cards: Card[];
  tone: "quiet" | "reunion";
  columns: string;
  delayMs: number;
}) {
  return (
    <section className="ds-rise" style={{ animationDelay: `${delayMs}ms` }}>
      <div className="mb-5 flex items-end justify-between gap-4 border-t border-[#26262B] pt-8">
        <h2 className="font-display text-3xl text-ink">{title}</h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{cards.length} acts</p>
      </div>
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${columns}`}>
        {cards.map(({ artist, record }, index) => (
          <Link
            key={artist.id}
            href={`/band/${artist.slug}`}
            className="board-card ds-rise group flex items-center gap-3 overflow-hidden rounded-xl border border-[#242429] bg-[#141417] p-3"
            style={{ animationDelay: `${delayMs + 70 + index * 70}ms` }}
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md">
              <AlbumArt
                src={artist.artwork.squareUrl}
                alt={`${artist.name} artist photo`}
                color={artist.artwork.dominantColor}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${tone === "reunion" ? "bg-amber" : "bg-quiet"}`}
                  aria-hidden="true"
                />
                <h3 className="font-display text-xl leading-none text-ink group-hover:text-amber">{artist.name}</h3>
              </div>
              <p className="mt-1.5 text-sm leading-5 text-muted">
                {record.status === "quiet" ? lastLine(record) : record.verdict}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-amber">
                View band <span className="card-arrow">→</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
