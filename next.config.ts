import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SHOW_PENDING_PREVIEW: process.env.NEXT_PUBLIC_SHOW_PENDING_PREVIEW ?? "true",
  },
  outputFileTracingIncludes: {
    "/opengraph-image": ["./src/lib/fonts/**/*"],
    "/band/[slug]/opengraph-image": ["./src/lib/fonts/**/*"],
  },
  async redirects() {
    return [
      {
        source: "/b/:slug",
        destination: "/band/:slug",
        permanent: true,
      },
      {
        source: "/b/:slug/opengraph-image",
        destination: "/band/:slug/opengraph-image",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
