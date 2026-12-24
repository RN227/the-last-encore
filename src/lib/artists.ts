import artistsFile from "../../config/artists.json";
import { artistsFileSchema, type Artist } from "./schema";

const parsed = artistsFileSchema.parse(artistsFile);

export const ARTISTS: Artist[] = parsed.artists;

export function getArtistBySlug(slug: string): Artist | undefined {
  return ARTISTS.find((artist) => artist.slug === slug);
}

export function getArtistById(id: string): Artist | undefined {
  return ARTISTS.find((artist) => artist.id === id);
}

export function relatedArtists(artist: Artist): Artist[] {
  return artist.relatedIds
    .map((id) => getArtistById(id))
    .filter((item): item is Artist => Boolean(item));
}

export function assertArtistRegistryIntegrity(artists: Artist[] = ARTISTS): void {
  const ids = new Set(artists.map((artist) => artist.id));
  const slugs = new Set(artists.map((artist) => artist.slug));
  if (ids.size !== artists.length) {
    throw new Error("Artist ids must be unique");
  }
  if (slugs.size !== artists.length) {
    throw new Error("Artist slugs must be unique");
  }
  for (const artist of artists) {
    if (artist.id !== artist.slug) {
      throw new Error(`Artist ${artist.id} must use a matching stable slug`);
    }
    for (const relatedId of artist.relatedIds) {
      if (!ids.has(relatedId)) {
        throw new Error(`${artist.id} links to missing artist ${relatedId}`);
      }
      const related = artists.find((item) => item.id === relatedId);
      if (!related?.relatedIds.includes(artist.id)) {
        throw new Error(`Cross-link ${artist.id} ↔ ${relatedId} is not bidirectional`);
      }
    }
  }
}
