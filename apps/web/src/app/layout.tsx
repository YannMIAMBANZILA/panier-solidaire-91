import type { Metadata, Viewport } from "next";
// Polices auto-hébergées (fontsource) : aucun appel à Google Fonts (RGPD).
import "@fontsource/nunito/800.css";
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Le Panier Solidaire 91",
    template: "%s · Le Panier Solidaire 91",
  },
  description:
    "Mise en relation des commerces donateurs et des associations d'aide alimentaire de l'Essonne contre le gaspillage.",
  applicationName: "Panier Solidaire 91",
};

export const viewport: Viewport = {
  themeColor: "#0F5F5C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
