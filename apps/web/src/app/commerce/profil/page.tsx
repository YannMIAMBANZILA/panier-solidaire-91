import type { Metadata } from "next";
import { ProfilePage } from "@/components/account/profile-page";

export const metadata: Metadata = { title: "Profil" };

/** E-COM-08 · Profil commerce (version minimale). */
export default function CommerceProfil() {
  return <ProfilePage organizationLabel="Commerce" />;
}
