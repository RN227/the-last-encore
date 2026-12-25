import { corroboratedRumour, RUMOUR_THRESHOLD } from "./authenticity";
import type { Artist, BandRecord, BandStatus, Concert, Signal } from "./schema";

export function deriveStatus(input: {
  artist: Artist;
  upcoming: Concert[];
  signals: Signal[];
  now?: Date;
}): BandStatus {
  const now = input.now ?? new Date();
  const futureOnSale = input.upcoming
    .map((concert) => concert.onSaleAt)
    .filter((value): value is string => Boolean(value))
    .map((value) => new Date(value))
    .filter((date) => date.getTime() > now.getTime())
    .sort((a, b) => a.getTime() - b.getTime())[0];

  if (futureOnSale) return "on_sale";
  if (input.upcoming.length > 0) return "touring";

  const heating = corroboratedRumour(input.signals, now);
  if (heating && heating.credibility >= RUMOUR_THRESHOLD) {
    return "rumour";
  }
  return "quiet";
}

export function buildVerdict(input: {
  artist: Artist;
  status: BandStatus;
  upcoming: Concert[];
  signals: Signal[];
  lastPlayed: BandRecord["lastPlayed"];
}): { verdict: string; citations: BandRecord["citations"] } {
  if (input.status === "on_sale" && input.upcoming[0]) {
    const next = input.upcoming[0];
    return {
      verdict: `Tickets for ${next.city} go on sale soon. Next European date ${next.date} at ${next.venue}.`,
      citations: [
        {
          sourceName: next.sourceName,
          sourceUrl: next.sourceUrl,
          publishedAt: next.onSaleAt,
        },
      ],
    };
  }

  if (input.status === "touring" && input.upcoming[0]) {
    const next = input.upcoming[0];
    const sold = next.soldOut ? " The listed run is sold out." : "";
    return {
      verdict: `Verified European dates are on the books. Next: ${next.date} · ${next.venue}, ${next.city} (${next.countryCode}).${sold}`,
      citations: [
        {
          sourceName: next.sourceName,
          sourceUrl: next.sourceUrl,
          publishedAt: null,
        },
      ],
    };
  }

  if (input.status === "rumour") {
    const signal = corroboratedRumour(input.signals) ?? input.signals[0];
    if (!signal) {
      return {
        verdict: "Quiet. No corroborated rumour has reached the 70/100 threshold.",
        citations: [],
      };
    }
    return {
      verdict: signal.title,
      citations: [
        {
          sourceName: signal.sourceName,
          sourceUrl: signal.sourceUrl,
          publishedAt: signal.publishedAt,
        },
      ],
    };
  }

  if (input.artist.watchType === "reunion") {
    const denial = input.signals.find((signal) =>
      /\b(nil|ruled out|rules out|no reunion|one-off|one off|always (his|my) plan)\b/i.test(signal.title),
    );
    const signal = denial ?? input.signals[0];
    return {
      verdict: signal
        ? `Quiet. No verified reunion announced. Latest cited note: ${signal.title}`
        : "Quiet. No verified reunion or European dates announced.",
      citations: signal
        ? [
            {
              sourceName: signal.sourceName,
              sourceUrl: signal.sourceUrl,
              publishedAt: signal.publishedAt,
            },
          ]
        : [],
    };
  }

  return {
    verdict: "No verified European dates announced.",
    citations: input.lastPlayed
      ? [
          {
            sourceName: input.lastPlayed.sourceName,
            sourceUrl: input.lastPlayed.sourceUrl,
            publishedAt: input.lastPlayed.date,
          },
        ]
      : [],
  };
}
