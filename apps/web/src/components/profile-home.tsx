import type { ReactNode } from "react";
import Image from "next/image";
import { LogoutButton } from "@/components/auth/logout-button";
import { ROLE_LABEL, type Role } from "@/lib/roles";

/** Gabarit provisoire des accueils de profil, remplacé écran par écran pendant les sprints. */
export function ProfileHome({
  role,
  firstName,
  screen,
  children,
}: {
  role: Role;
  firstName: string;
  screen: string;
  children?: ReactNode;
}) {
  return (
    <main id="contenu" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-primary p-6 text-white">
        <div className="flex items-center gap-4">
          <Image src="/brand/logo5-blanc-sur-vert.svg" alt="" width={56} height={56} />
          <div>
            <p className="text-caption">{ROLE_LABEL[role]}</p>
            <h1 className="text-title-22">Bonjour {firstName}</h1>
          </div>
        </div>
        <LogoutButton />
      </header>
      <section className="rounded-card bg-white p-6">
        <p className="text-caption text-muted">Écran {screen}</p>
        {children}
      </section>
    </main>
  );
}
