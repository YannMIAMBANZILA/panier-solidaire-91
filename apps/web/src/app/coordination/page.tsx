import type { Metadata } from "next";
import Link from "next/link";
import { ProfileHome } from "@/components/profile-home";
import { ROLE_LABEL } from "@/lib/roles";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: `Accueil ${ROLE_LABEL.COORDINATION.toLowerCase()}` };

export default async function Page() {
  const session = await requireRole("COORDINATION");
  return (
    <ProfileHome role="COORDINATION" firstName={session.firstName} screen="E-COORD-01">
      <p className="mt-2">La file des inscriptions à valider arrive au sprint 3 (PS91-22).</p>
      <Link
        href="/coordination/attestations"
        className="mt-4 inline-block font-bold text-primary underline"
      >
        Produire une attestation de dons (E-COORD-03)
      </Link>
    </ProfileHome>
  );
}
