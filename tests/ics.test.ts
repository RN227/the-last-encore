import { describe, expect, it } from "vitest";
import { buildIcs, icsFilename } from "../src/lib/ics";

describe(".ics calendar generation", () => {
  const ics = buildIcs(
    {
      uid: "oasis-2027-05-21-glasgow@encore",
      title: "Oasis — Celtic Park, Glasgow",
      date: "2027-05-21",
      venue: "Celtic Park",
      city: "Glasgow",
      countryCode: "GB",
      url: "https://www.oasisinet.com/",
    },
    new Date("2026-12-24T12:00:00Z"),
  );

  it("emits a valid VCALENDAR with an all-day event", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270521");
    expect(ics).toContain("DTEND;VALUE=DATE:20270522");
    expect(ics).toContain("SUMMARY:Oasis — Celtic Park\\, Glasgow");
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  it("includes 24h, 6h and 1h VALARM reminders", () => {
    const alarms = ics.split("BEGIN:VALARM").length - 1;
    expect(alarms).toBe(3);
    expect(ics).toContain("TRIGGER:-P1D");
    expect(ics).toContain("TRIGGER:-PT6H");
    expect(ics).toContain("TRIGGER:-PT1H");
    expect(ics).toContain("Oasis — Celtic Park\\, Glasgow in 24 hours");
    expect(ics).toContain("Oasis — Celtic Park\\, Glasgow in 6 hours");
    expect(ics).toContain("Oasis — Celtic Park\\, Glasgow in 1 hour");
  });

  it("builds a downloadable filename", () => {
    expect(icsFilename("oasis", "2027-05-21", "Glasgow")).toBe("oasis-2027-05-21-glasgow.ics");
  });
});
