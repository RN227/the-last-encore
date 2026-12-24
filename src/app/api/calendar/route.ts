import { NextRequest, NextResponse } from "next/server";
import { getArtistBySlug, isPubliclyListed } from "@/lib/artists";
import { getBandRecord } from "@/lib/board";
import { buildIcs, icsFilename } from "@/lib/ics";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  const id = request.nextUrl.searchParams.get("id");
  if (!slug || !id) {
    return NextResponse.json({ error: "slug and id are required" }, { status: 400 });
  }

  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) {
    return NextResponse.json({ error: "Unknown artist" }, { status: 404 });
  }
  const record = getBandRecord(artist.id);
  const concert = record?.upcoming.find((item) => item.id === id);
  if (!concert) {
    return NextResponse.json({ error: "Unknown concert" }, { status: 404 });
  }

  const body = buildIcs({
    uid: `${concert.id}@encore`,
    title: `${artist.name} — ${concert.venue}, ${concert.city}`,
    date: concert.date,
    venue: concert.venue,
    city: concert.city,
    countryCode: concert.countryCode,
    url: concert.ticketUrl,
    description: `${artist.name} at ${concert.venue}, ${concert.city} (${concert.countryCode}). Source: ${concert.sourceUrl}`,
  });

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${icsFilename(artist.slug, concert.date, concert.city)}"`,
    },
  });
}
