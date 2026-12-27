import type { Metadata } from "next";
import { ProfileHome } from "@/components/profile-home";
import { ROLE_LABEL } from "@/lib/roles";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: `Accueil ${ROLE_LABEL.ASSOCIATION.toLowerCase()}` };

export default async function Page() {
  const session = await requireRole("ASSOCIATION");
  return (
    <ProfileHome role="ASSOCIATION" firstName={session.firstName} screen="E-ASSO-01">
      <p className="mt-2">La liste des lots disponibles arrive au sprint 2 (PS91-18).</p>
    </ProfileHome>
  );
}
