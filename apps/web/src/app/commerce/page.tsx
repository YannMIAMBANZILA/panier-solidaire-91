import type { Metadata } from "next";
import { ProfileHome } from "@/components/profile-home";
import { ROLE_LABEL } from "@/lib/roles";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: `Accueil ${ROLE_LABEL.COMMERCE.toLowerCase()}` };

export default async function Page() {
  const session = await requireRole("COMMERCE");
  return (
    <ProfileHome role="COMMERCE" firstName={session.firstName} screen="E-COM-01">
      <p className="mt-2">
        Vos lots du jour et la déclaration d&apos;un lot arrivent avec PS91-16 et PS91-17.
      </p>
    </ProfileHome>
  );
}
