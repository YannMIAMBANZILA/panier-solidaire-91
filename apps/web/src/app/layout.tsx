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
      <body className="flex min-h-full flex-col">
        {/* Lien d'évitement (RGAA 12.7) : premier élément atteint au clavier. */}
        <a
          href="#contenu"
          className="sr-only z-50 rounded-full bg-white font-bold text-primary shadow-md focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:px-6 focus:py-3"
        >
          Aller au contenu
        </a>
        {children}
      </body>
    </html>
  );
}
