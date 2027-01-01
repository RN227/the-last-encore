import { afterEach, describe, expect, it, vi } from "vitest";
import type { Concert } from "../src/lib/schema";
import {
  diffActDates,
  emitTicketmasterFailureAnnotation,
  formatScanSummaryMarkdown,
  formatTicketmasterFailureWarning,
  formatTicketmasterSummaryLine,
  summarizeTicketmasterScan,
  ticketmasterHttpStatus,
  type ActScanSummary,
} from "../src/lib/refresh";
import { TicketmasterHttpError } from "../src/lib/ticketmaster";

function concert(partial: Partial<Concert> & Pick<Concert, "date" | "city" | "venue" | "countryCode">): Concert {
  return {
    id: `${partial.date}-${partial.city}`,
    ticketUrl: "https://www.ticketmaster.com/event/1",
    sourceName: "Ticketmaster",
    sourceUrl: "https://www.ticketmaster.com/event/1",
    onSaleAt: null,
    soldOut: false,
    ...partial,
  };
}

function act(partial: Partial<ActScanSummary> & Pick<ActScanSummary, "artistId" | "name" | "ticketmaster">): ActScanSummary {
  return {
    datesAdded: 0,
    datesRemoved: 0,
    soldOutChanged: 0,
    statusChanged: false,
    previousStatus: "quiet",
    status: "quiet",
    signalCount: 0,
    upcomingCount: 0,
    upcomingUsCount: 0,
    ...partial,
  };
}

describe("scan summary helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("counts added, removed, and sold-out flips across EU and US pools", () => {
    const previousEu = [
      concert({ date: "2027-05-01", city: "London", venue: "Wembley", countryCode: "GB", soldOut: true }),
      concert({ date: "2027-05-10", city: "Paris", venue: "Stade de France", countryCode: "FR" }),
    ];
    const previousUs = [
      concert({ date: "2027-06-01", city: "Chicago, IL", venue: "Soldier Field", countryCode: "US" }),
    ];
    const nextEu = [
      concert({ date: "2027-05-01", city: "London", venue: "Wembley", countryCode: "GB", soldOut: false }),
      concert({ date: "2027-05-20", city: "Berlin", venue: "Olympiastadion", countryCode: "DE" }),
    ];
    const nextUs = [
      concert({ date: "2027-06-01", city: "Chicago, IL", venue: "Soldier Field", countryCode: "US" }),
      concert({ date: "2027-06-15", city: "Boston, MA", venue: "Fenway", countryCode: "US" }),
    ];

    expect(diffActDates(previousEu, previousUs, nextEu, nextUs)).toEqual({
      datesAdded: 2,
      datesRemoved: 1,
      soldOutChanged: 1,
    });
  });

  it("formats a concise markdown summary for the workflow PR body", () => {
    const markdown = formatScanSummaryMarkdown({
      scannedAt: "2027-01-01T06:00:00.000Z",
      ticketmasterUsed: true,
      acts: [
        act({
          artistId: "oasis",
          name: "Oasis",
          datesAdded: 1,
          datesRemoved: 2,
          soldOutChanged: 1,
          statusChanged: false,
          previousStatus: "touring",
          status: "touring",
          signalCount: 3,
          upcomingCount: 10,
          upcomingUsCount: 4,
          ticketmaster: { outcome: "ok" },
        }),
      ],
    });

    expect(markdown).toContain("# Board scan 2027-01-01");
    expect(markdown).toContain("Ticketmaster: ok for 1 acts, failed for 0 acts");
    expect(markdown).not.toContain("Ticketmaster key used:");
    expect(markdown).not.toContain("⚠️ Ticketmaster failed");
    expect(markdown).toContain("+1 / −2 dates");
    expect(markdown).toContain("1 sold-out flips");
    expect(markdown).toContain("3 signals");
  });

  it("rolls up Ticketmaster ok/failed counts and unique HTTP statuses", () => {
    const acts = [
      act({ artistId: "oasis", name: "Oasis", ticketmaster: { outcome: "ok" } }),
      act({
        artistId: "metallica",
        name: "Metallica",
        ticketmaster: { outcome: "failed", httpStatus: 401 },
      }),
      act({
        artistId: "eric-clapton",
        name: "Eric Clapton",
        ticketmaster: { outcome: "failed", httpStatus: 401 },
      }),
      act({
        artistId: "robert-plant",
        name: "Robert Plant",
        ticketmaster: { outcome: "failed", httpStatus: 403 },
      }),
      act({ artistId: "pink-floyd", name: "Pink Floyd", ticketmaster: { outcome: "skipped_no_id" } }),
    ];

    expect(summarizeTicketmasterScan(acts)).toEqual({
      ok: 1,
      failed: 3,
      attempted: 4,
      httpStatuses: [401, 403],
    });
    expect(formatTicketmasterSummaryLine(acts)).toBe(
      "Ticketmaster: ok for 1 acts, failed for 3 acts (HTTP 401, 403)",
    );
    expect(formatTicketmasterFailureWarning(acts)).toBe(
      "⚠️ Ticketmaster failed for 3 of 4 acts (HTTP 401, 403). Dates for those acts were kept from the previous scan.",
    );
  });

  it("puts a Ticketmaster failure warning at the top of the scan summary markdown", () => {
    const markdown = formatScanSummaryMarkdown({
      scannedAt: "2027-01-01T06:00:00.000Z",
      ticketmasterUsed: true,
      acts: [
        act({
          artistId: "oasis",
          name: "Oasis",
          ticketmaster: { outcome: "failed", httpStatus: 401 },
        }),
        act({
          artistId: "pink-floyd",
          name: "Pink Floyd",
          ticketmaster: { outcome: "skipped_no_id" },
        }),
      ],
    });

    expect(markdown.startsWith("⚠️ Ticketmaster failed for 1 of 1 acts (HTTP 401).")).toBe(true);
    expect(markdown).toContain(
      "Dates for those acts were kept from the previous scan.",
    );
    expect(markdown).toContain("Ticketmaster: ok for 0 acts, failed for 1 acts (HTTP 401)");
    expect(markdown.indexOf("⚠️")).toBeLessThan(markdown.indexOf("# Board scan"));
  });

  it("reports key-not-used when no Ticketmaster key was available", () => {
    const acts = [
      act({ artistId: "oasis", name: "Oasis", ticketmaster: { outcome: "skipped_no_key" } }),
      act({ artistId: "pink-floyd", name: "Pink Floyd", ticketmaster: { outcome: "skipped_no_key" } }),
    ];
    expect(formatTicketmasterSummaryLine(acts)).toBe("Ticketmaster: key not used");
    expect(formatTicketmasterFailureWarning(acts)).toBeNull();
  });

  it("emits a GitHub Actions ::warning:: annotation without failing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const acts = [
      act({
        artistId: "oasis",
        name: "Oasis",
        ticketmaster: { outcome: "failed", httpStatus: 401 },
      }),
    ];

    emitTicketmasterFailureAnnotation(acts);
    expect(warn).toHaveBeenCalledWith(
      "::warning::⚠️ Ticketmaster failed for 1 of 1 acts (HTTP 401). Dates for those acts were kept from the previous scan.",
    );

    warn.mockClear();
    emitTicketmasterFailureAnnotation([
      act({ artistId: "oasis", name: "Oasis", ticketmaster: { outcome: "ok" } }),
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("extracts Ticketmaster HTTP status from typed and string errors", () => {
    expect(ticketmasterHttpStatus(new TicketmasterHttpError("oasis", 401))).toBe(401);
    expect(ticketmasterHttpStatus(new Error("Ticketmaster failed for oasis: 503"))).toBe(503);
    expect(ticketmasterHttpStatus(new Error("network down"))).toBeNull();
    expect(ticketmasterHttpStatus("boom")).toBeNull();
  });
});
