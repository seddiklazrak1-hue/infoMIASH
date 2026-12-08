import type { NextConfig } from "next";

// cacheComponents désactivé volontairement : l'app est surtout côté client
// (localStorage, Monaco, Pyodide) et les pages de contenu sont pré-générées.
const nextConfig: NextConfig = {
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
