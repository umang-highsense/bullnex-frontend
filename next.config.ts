import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Off: in development React would otherwise run every page's effects twice (each API called twice, first one cancelled).
  reactStrictMode: false,
  cacheComponents: true,
  partialPrefetching: true,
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
