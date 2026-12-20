import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Le Panier Solidaire 91",
    short_name: "Panier 91",
    description: "Dons alimentaires entre commerces et associations de l'Essonne",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#F2F7F6",
    theme_color: "#0F5F5C",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/logo5-icone-appli.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
