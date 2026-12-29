import type { Metadata } from "next";
import { LogoutButton } from "@/components/auth/logout-button";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Profil" };

type Me = {
  user: {
    firstName: string;
    lastName: string;
    email: string;
    organization: { name: string } | null;
  };
};

/** E-COM-08 · Profil commerce (version minimale). */
export default async function ProfilPage() {
  const { user } = await apiGet<Me>("/auth/me");
  return (
    <>
      <PageHeader title="Profil" />
      <main id="contenu" className="flex flex-col gap-6 px-4 py-6">
        <dl className="flex flex-col gap-4 rounded-card bg-white p-6">
          <div>
            <dt className="text-caption text-muted">Nom</dt>
            <dd className="font-bold">
              {user.firstName} {user.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Commerce</dt>
            <dd className="font-bold">{user.organization?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-caption text-muted">E-mail</dt>
            <dd className="font-bold break-all">{user.email}</dd>
          </div>
        </dl>
        <LogoutButton />
      </main>
    </>
  );
}
