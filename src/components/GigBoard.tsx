import Link from "next/link";
import { AlbumArt } from "@/components/AlbumArt";
import {
  formatDisplayDate,
  formatUpcomingDateCount,
  lastShowCardLine,
  regionHref,
  type BoardRegion,
  type RegionCard,
} from "@/lib/board";
import { predictionBoardChip, predictionEstimateRows } from "@/lib/prediction";
import type { BandRecord } from "@/lib/schema";

function lastLine(record: BandRecord, region: BoardRegion): string {
  return lastShowCardLine(record, region);
}

function SectionHeading({
  title,
  subtitle,
  count,
}: {
  title: string;
  subtitle: string;
  count: number;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-3xl text-ink">{title}</h2>
        <p className="mt-1 font-display text-lg italic leading-none text-muted">{subtitle}</p>
      </div>
      <p className="label-mono label-mono-wide text-muted">{count} acts</p>
    </div>
  );
}

export function GigBoard({ cards, region }: { cards: RegionCard[]; region: BoardRegion }) {
  const touring = cards.filter((card) => card.status === "touring" || card.status === "on_sale");
  const quietActive = cards.filter(
    (card) => card.artist.watchType === "active" && card.status !== "touring" && card.status !== "on_sale",
  );
  const reunion = cards.filter((card) => card.artist.watchType === "reunion");

  return (
    <div className="space-y-12">
      <section className="ds-rise" style={{ animationDelay: "210ms" }}>
        <SectionHeading title="On Tour" subtitle="Amps are hot" count={touring.length} />
        {touring.length === 0 ? (
          <p className="text-sm text-muted">
            {region === "us"
              ? "No verified US dates are on the books right now."
              : "No verified European dates are on the books right now."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {touring.map((card, index) => {
              const next = card.dates[0];
              return (
                <Link
                  key={`${region}-${card.artist.id}`}
                  href={regionHref(`/band/${card.artist.slug}`, region)}
                  className="board-card ds-rise group block overflow-hidden rounded-xl border border-border bg-surface"
                  style={{ animationDelay: `${280 + index * 70}ms` }}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <AlbumArt
                      src={card.artist.artwork.squareUrl}
                      alt={`${card.artist.name} artist photo`}
                      color={card.artist.artwork.dominantColor}
                      loading="eager"
                    />
                    <span className="label-mono absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-black/65 px-3 py-1 text-ink backdrop-blur-sm">
                      <span className="alive-pulse h-1.5 w-1.5 rounded-full bg-live" aria-hidden="true" />
                      On tour
                    </span>
                  </div>
                  <div className="px-4 pb-4 pt-4">
                    <h3 className="font-display text-[1.7rem] leading-none text-ink group-hover:text-amber">
                      {card.artist.name}
                    </h3>
                    <p className="label-mono label-mono-wide mt-3 text-amber">Up next</p>
                    {next ? (
                      <p className="mt-2 font-mono text-sm leading-5 text-ink">
                        {formatDisplayDate(next.date)} · {next.city}
                        <span className="mt-0.5 block text-muted">
                          {next.venue} · {next.countryCode}
                        </span>
                      </p>
                    ) : null}
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                      <p className="font-mono text-xs text-muted">{formatUpcomingDateCount(card.dates)}</p>
                      <span className="label-mono text-amber">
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
        subtitle="In the wings"
        cards={quietActive}
        tone="quiet"
        columns="lg:grid-cols-4"
        delayMs={490}
        region={region}
      />
      <WatchSection
        title="Reunion Watch"
        subtitle="Never say never"
        cards={reunion}
        tone="reunion"
        columns="lg:grid-cols-3"
        delayMs={560}
        region={region}
      />
    </div>
  );
}

function WatchSection({
  title,
  subtitle,
  cards,
  tone,
  columns,
  delayMs,
  region,
}: {
  title: string;
  subtitle: string;
  cards: RegionCard[];
  tone: "quiet" | "reunion";
  columns: string;
  delayMs: number;
  region: BoardRegion;
}) {
  return (
    <section className="ds-rise" style={{ animationDelay: `${delayMs}ms` }}>
      <div className="border-t border-border pt-8">
        <SectionHeading title={title} subtitle={subtitle} count={cards.length} />
      </div>
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${columns}`}>
        {cards.map((card, index) => (
          <Link
            key={`${region}-${card.artist.id}`}
            href={regionHref(`/band/${card.artist.slug}`, region)}
            className="board-card ds-rise group flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-surface p-3"
            style={{ animationDelay: `${delayMs + 70 + index * 70}ms` }}
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md">
              <AlbumArt
                src={card.artist.artwork.squareUrl}
                alt={`${card.artist.name} artist photo`}
                color={card.artist.artwork.dominantColor}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${tone === "reunion" ? "bg-amber" : "bg-quiet"}`}
                  aria-hidden="true"
                />
                <h3 className="font-display text-xl leading-none text-ink group-hover:text-amber">{card.artist.name}</h3>
              </div>
              <p className="mt-2 text-sm leading-5 text-muted">
                {card.status === "quiet" ? lastLine(card.record, region) : card.record.verdict}
              </p>
              {(() => {
                const rows = predictionEstimateRows(card.record.prediction, card.artist.watchType);
                if (rows.length === 0) return null;
                return (
                  <p className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[11px] leading-none tracking-wide text-muted">
                    {rows.map((row) => (
                      <span key={row.scope}>{predictionBoardChip(row.score, row.scope)}</span>
                    ))}
                  </p>
                );
              })()}
              <p className="label-mono mt-1 text-amber">
                View band <span className="card-arrow">→</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
