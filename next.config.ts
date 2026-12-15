import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Serve local and synced Steam assets directly without runtime image transforms.
    unoptimized: true,
  },
};

export default nextConfig;
