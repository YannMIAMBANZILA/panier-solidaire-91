import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { isResetLinkValid } from "@/lib/api";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  // Page atteinte par un lien personnel : ni indexée, ni transmise en référent.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Suite de E-AUTH-02 : choix du nouveau mot de passe depuis le lien reçu par e-mail. */
export default async function NouveauMotDePassePage({
  searchParams,
}: PageProps<"/mot-de-passe/nouveau">) {
  const { jeton } = await searchParams;
  const token = typeof jeton === "string" && TOKEN.test(jeton) ? jeton : null;
  const valid = token ? await isResetLinkValid(token) : false;

  return (
    <>
      <PageHeader
        title="Nouveau mot de passe"
        backHref="/connexion"
        backLabel="Retour à la connexion"
      />
      <main id="contenu" className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-6">
        {token && valid ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-card bg-white p-6 text-center">
            <CircleAlert aria-hidden="true" className="size-12 text-error" />
            <h2 className="text-title-22">Lien expiré ou déjà utilisé</h2>
            <p>
              Pour votre sécurité, un lien ne sert qu&apos;une fois et reste valable 30 minutes.
              Faites une nouvelle demande : vous recevrez un nouveau lien.
            </p>
            <Link href="/mot-de-passe-oublie" className={buttonVariants()}>
              Recevoir un nouveau lien
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
