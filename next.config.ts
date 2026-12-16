import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

// Écrit par scripts/prepare-sandbox.ts pendant un déploiement Vercel.
const snapshot = existsSync(".sandbox-snapshot") ? readFileSync(".sandbox-snapshot", "utf8").trim() : "";
// Sans base ni machine d'exécution, le site est construit sans comptes.
const accounts = process.env.VERCEL ? !!snapshot && !!process.env.TURSO_DATABASE_URL : !process.env.NETLIFY;

// cacheComponents désactivé volontairement : l'app est surtout côté client
// (localStorage, Monaco, Pyodide) et les pages de contenu sont pré-générées.
const nextConfig: NextConfig = {
  // Serveur autonome pour l'image Docker (voir Dockerfile).
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_ACCOUNTS: accounts ? "1" : "0", SANDBOX_SNAPSHOT: snapshot },
  serverExternalPackages: ["@libsql/client", "@vercel/sandbox"],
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
