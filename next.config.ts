import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Catalog photos are already compressed WebP files; serve originals directly.
    // Avoid runtime optimization quotas blocking public product images.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "hdcqapzcuijnumtigxot.supabase.co",
        pathname: "/storage/v1/object/public/product-images/**",
      },
    ],
  },
};

export default nextConfig;