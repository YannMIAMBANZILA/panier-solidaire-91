"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CloudOff } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

/**
 * Écran affiché par les error.tsx (PS91-43) : API arrêtée ou erreur inattendue.
 * On ne montre jamais le détail technique ; il reste dans la console du serveur.
 */
export function ServiceUnavailable({
  error,
  retry,
  homeHref = "/",
}: {
  error: unknown;
  retry: () => void;
  homeHref?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="contenu" className="flex flex-1 flex-col px-4 py-10">
      <section
        role="alert"
        aria-labelledby="indisponible"
        className="flex flex-col items-center gap-4 rounded-card bg-white p-8 text-center"
      >
        <CloudOff aria-hidden="true" className="size-12 text-primary" />
        <h1 id="indisponible" className="text-title-28">
          Service momentanément indisponible
        </h1>
        <p className="text-muted">
          Nous n&apos;arrivons pas à joindre le serveur. Vos données ne sont pas perdues. Réessayez
          dans quelques instants.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button onClick={() => retry()}>Réessayer</Button>
          <Link href={homeHref} className={buttonVariants({ variant: "secondary" })}>
            Revenir à l&apos;accueil
          </Link>
        </div>
      </section>
    </main>
  );
}
