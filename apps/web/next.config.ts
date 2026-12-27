import type { NextConfig } from "next";

// L'API Express est servie sous la même origine que le front grâce à cette réécriture :
// le cookie de session httpOnly reste « first-party » (SameSite=Lax) et il n'y a pas de CORS.
const API_URL = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Toutes les pages métier dépendent de l'utilisateur connecté : pas de Cache Components.
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_URL}/api/v1/:path*` }];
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
