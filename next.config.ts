import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Todo vive en el teléfono: se exporta como sitio estático en `out/`.
  output: "export",
  experimental: {
    agentFeedback: true,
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
