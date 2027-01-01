import type { NextConfig } from "next";

// L'API Express est servie sous la même origine que le front grâce à cette réécriture :
// le cookie de session httpOnly reste « first-party » (SameSite=Lax) et il n'y a pas de CORS.
const API_URL = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
const isDev = process.env.NODE_ENV !== "production";

/**
 * En-têtes de sécurité du site (PS91-27), équivalents de Helmet côté API.
 * CSP : tout vient de la même origine (polices auto-hébergées, API réécrite sous /api/v1).
 * 'unsafe-inline' reste nécessaire aux scripts d'hydratation de Next sans nonce ;
 * 'unsafe-eval' seulement en développement (rechargement à chaud).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Ignoré en HTTP local ; actif derrière Caddy en HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Toutes les pages métier dépendent de l'utilisateur connecté : pas de Cache Components.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Polices lues par les e-mails (webmails) : chargées depuis un autre domaine, donc CORS.
      { source: "/fonts/:file*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
    ];
  },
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
