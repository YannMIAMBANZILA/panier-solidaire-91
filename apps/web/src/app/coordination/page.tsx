import type { Metadata } from "next";
import Link from "next/link";
import { FileText, PackageSearch, UserPlus } from "lucide-react";
import { ProfileHome } from "@/components/profile-home";
import { apiGet } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/roles";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: `Accueil ${ROLE_LABEL.COORDINATION.toLowerCase()}` };

export default async function Page() {
  const session = await requireRole("COORDINATION");
  const { pending } = await apiGet<{ pending: number }>("/coordination/registrations/count");
  const links = [
    {
      href: "/coordination/inscriptions",
      icon: UserPlus,
      label: "Inscriptions à valider",
      detail:
        pending === 0
          ? "Aucune demande en attente"
          : `${pending} demande${pending > 1 ? "s" : ""} en attente`,
    },
    {
      href: "/coordination/lots",
      icon: PackageSearch,
      label: "Suivi des lots",
      detail: "Tous les lots du réseau, les plus urgents en tête",
    },
    {
      href: "/coordination/attestations",
      icon: FileText,
      label: "Attestations de dons",
      detail: "Produire le reçu fiscal d'un commerce sur une période",
    },
  ];
  return (
    <ProfileHome role="COORDINATION" firstName={session.firstName} screen="E-COORD-01">
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {links.map(({ href, icon: Icon, label, detail }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-touch items-center gap-4 rounded-card border-2 border-border bg-white p-4 hover:border-primary"
            >
              <Icon aria-hidden="true" className="size-6 shrink-0 text-primary" />
              <span className="flex flex-col">
                <span className="font-bold">{label}</span>
                <span className="text-caption text-muted">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ProfileHome>
  );
}
