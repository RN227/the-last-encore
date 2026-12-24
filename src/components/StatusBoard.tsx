"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Countdown } from "@/components/Countdown";
import { CredibilityBadge, StatusBadge, WatchTag } from "@/components/StatusBadge";
import { formatDisplayDate } from "@/lib/board";
import type { Artist, BandRecord } from "@/lib/schema";

type Card = { artist: Artist; record: BandRecord };

const FILTERS = [
  { id: "all", label: "All" },
  { id: "touring", label: "Touring" },
  { id: "on_sale", label: "On Sale" },
  { id: "quiet", label: "Quiet" },
  { id: "reunion", label: "Reunion Watch" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

export function StatusBoard({ cards }: { cards: Card[] }) {
  const [filter, setFilter] = useState<FilterId>("all");

  const visible = useMemo(() => {
    return cards.filter(({ artist, record }) => {
      if (filter === "all") return true;
      if (filter === "reunion") return artist.watchType === "reunion";
      if (filter === "touring") return record.status === "touring";
      if (filter === "on_sale") return record.status === "on_sale";
      return record.status === "quiet";
    });
  }, [cards, filter]);

  return (
    <section>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] ${
                active ? "border-cream bg-cream text-vinyl" : "border-hairline text-stone hover:text-cream"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 border border-hairline bg-sleeve p-5 text-sm text-stone">
          {filter === "on_sale"
            ? "No verified European ticket on-sales are upcoming right now."
            : "No acts match this filter."}
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map(({ artist, record }) => {
          const next = record.upcoming[0];
          const related = artist.relatedIds
            .map((id) => cards.find((card) => card.artist.id === id)?.artist)
            .filter((item): item is Artist => Boolean(item));

          return (
            <article key={artist.id} className="flex flex-col border border-hairline bg-sleeve p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone">
                    {artist.watchType === "reunion" ? "Reunion watch" : "Active watch"}
                  </p>
                  <h2 className="mt-1 font-display text-3xl leading-none text-cream">
                    <Link href={`/b/${artist.slug}`} className="hover:text-gold">
                      {artist.name}
                    </Link>
                  </h2>
                </div>
                {record.status !== "quiet" && record.credibility !== null ? (
                  <CredibilityBadge score={record.credibility} />
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge status={record.status} />
                <WatchTag reunion={artist.watchType === "reunion"} />
              </div>

              <p className="mt-3 text-sm leading-6 text-stone">{record.verdict}</p>

              {next ? (
                <p className="mt-3 font-mono text-xs text-cream">
                  Next EU · {formatDisplayDate(next.date)} · {next.city} · {next.countryCode}
                </p>
              ) : null}

              {record.nextOnSaleAt ? <Countdown iso={record.nextOnSaleAt} label="On sale" /> : null}

              {related.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {related.map((item) => (
                    <Link
                      key={item.id}
                      href={`/b/${item.slug}`}
                      className="rounded-full border border-hairline px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-stone hover:text-cream"
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
              ) : null}

              <Link
                href={`/b/${artist.slug}`}
                className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-gold"
              >
                Open dossier
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
