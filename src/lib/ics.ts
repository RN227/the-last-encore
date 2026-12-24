export type CalendarEventInput = {
  uid: string;
  title: string;
  date: string;
  venue: string;
  city: string;
  countryCode: string;
  url?: string | null;
  description?: string | null;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function icsDate(date: string): string {
  return date.replaceAll("-", "");
}

function stampNow(now = new Date()): string {
  return (
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
  );
}

function escapeText(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replaceAll("\n", "\\n");
}

function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let remaining = line;
  chunks.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length > 0) {
    chunks.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return chunks.join("\r\n");
}

function alarm(trigger: string, description: string): string[] {
  return [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(description)}`,
    `TRIGGER:${trigger}`,
    "END:VALARM",
  ];
}

export function buildIcs(event: CalendarEventInput, now = new Date()): string {
  const start = icsDate(event.date);
  const endDate = new Date(`${event.date}T00:00:00Z`);
  endDate.setUTCDate(endDate.getUTCDate() + 1);
  const end = `${endDate.getUTCFullYear()}${pad(endDate.getUTCMonth() + 1)}${pad(endDate.getUTCDate())}`;
  const location = `${event.venue}, ${event.city}, ${event.countryCode}`;
  const description = event.description ?? `${event.title} at ${location}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Encore//European Tour Radar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeText(event.uid)}`,
    `DTSTAMP:${stampNow(now)}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(location)}`,
    `DESCRIPTION:${escapeText(description)}`,
    ...(event.url ? [`URL:${event.url}`] : []),
    ...alarm("-P1D", `${event.title} in 24 hours`),
    ...alarm("-PT6H", `${event.title} in 6 hours`),
    ...alarm("-PT1H", `${event.title} in 1 hour`),
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function icsFilename(artistSlug: string, date: string, city: string): string {
  const safeCity = city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${artistSlug}-${date}-${safeCity}.ics`;
}
