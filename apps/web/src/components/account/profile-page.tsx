import { LogoutButton } from "@/components/auth/logout-button";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";

type Me = {
  user: {
    firstName: string;
    lastName: string;
    email: string;
    organization: { name: string } | null;
  };
};

/** Profil minimal commun aux profils (E-COM-08, E-ASSO-08). */
export async function ProfilePage({ organizationLabel }: { organizationLabel: string }) {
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
            <dt className="text-caption text-muted">{organizationLabel}</dt>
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
