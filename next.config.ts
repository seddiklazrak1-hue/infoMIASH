import type { NextConfig } from "next";

// cacheComponents désactivé volontairement : l'app est surtout côté client
// (localStorage, Monaco, Pyodide) et les pages de contenu sont pré-générées.
const nextConfig: NextConfig = {
  // Serveur autonome pour l'image Docker (voir Dockerfile).
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_ACCOUNTS: process.env.VERCEL || process.env.NETLIFY ? "0" : "1" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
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
