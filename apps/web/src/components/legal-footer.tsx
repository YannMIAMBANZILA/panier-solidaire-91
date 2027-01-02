import Link from "next/link";

export const LEGAL_LINKS = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/accessibilite", label: "Accessibilité : partiellement conforme" },
  { href: "/engagements", label: "Engagements RSE" },
] as const;

/** Pied de page des écrans publics : liens obligatoires (LCEN, RGPD, RGAA). */
export function LegalFooter() {
  return (
    <footer className="mt-auto px-4 py-6">
      <nav aria-label="Informations légales">
        <ul className="flex flex-wrap justify-center gap-x-6 text-muted">
          {LEGAL_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="inline-flex min-h-12 items-center underline hover:text-primary"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
