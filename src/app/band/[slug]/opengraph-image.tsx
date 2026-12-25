import { notFound } from "next/navigation";
import { getArtistBySlug, isPubliclyListed } from "@/lib/artists";
import { getBandRecord } from "@/lib/board";
import { bandOgImage, OG_SIZE } from "@/lib/og";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = getArtistBySlug(slug);
  if (!artist || !isPubliclyListed(artist)) notFound();
  const record = getBandRecord(artist.id);
  if (!record) notFound();
  return bandOgImage(artist, record);
}
