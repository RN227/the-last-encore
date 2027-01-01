import type { MetadataRoute } from "next";
import { AI_AND_SEARCH_BOTS } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/lab/", "/lab"],
      },
      ...AI_AND_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: ["/lab/", "/lab"],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
