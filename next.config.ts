import type { NextConfig } from "next";

const r2PublicUrl = process.env.R2_PUBLIC_BASE_URL
  ? new URL(process.env.R2_PUBLIC_BASE_URL)
  : null;

if (
  r2PublicUrl &&
  (r2PublicUrl.protocol !== "https:" ||
    r2PublicUrl.username ||
    r2PublicUrl.password ||
    r2PublicUrl.pathname !== "/" ||
    r2PublicUrl.search ||
    r2PublicUrl.hash)
) {
  throw new Error("R2_PUBLIC_BASE_URL must be an HTTPS origin without a path.");
}

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      ...(r2PublicUrl
        ? [{ protocol: "https" as const, hostname: r2PublicUrl.hostname, pathname: "/**" }]
        : []),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
