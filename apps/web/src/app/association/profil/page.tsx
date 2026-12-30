import type { Metadata } from "next";
import { ProfilePage } from "@/components/account/profile-page";

export const metadata: Metadata = { title: "Profil" };

/** E-ASSO-08 · Profil association (version minimale). */
export default function AssociationProfil() {
  return <ProfilePage organizationLabel="Association" />;
}
