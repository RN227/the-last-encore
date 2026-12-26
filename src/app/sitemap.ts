import type { MetadataRoute } from "next";
import { visibleArtists } from "@/lib/artists";
import { scanLastModified } from "@/lib/seo";
import { SITE_URL, bandUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = scanLastModified();
  return [
    {
      url: SITE_URL,
      lastModified,
    },
    ...visibleArtists().map((artist) => ({
      url: bandUrl(artist.slug),
      lastModified,
    })),
  ];
}
