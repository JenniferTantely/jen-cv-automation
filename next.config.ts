import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // The badge of the development server would sit on the message box of the studio.
  ...(process.env.STUDIO === "1" ? { devIndicators: false as const } : {}),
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
