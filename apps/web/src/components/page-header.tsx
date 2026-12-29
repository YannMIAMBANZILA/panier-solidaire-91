import Image from "next/image";
import Link from "next/link";
import { Undo2 } from "lucide-react";

/** En-tête blanc des écrans mobiles : logo ou bouton retour (cercle de 48 px) + titre. */
export function PageHeader({ title, backHref }: { title: string; backHref?: string }) {
  return (
    <header className="flex items-center gap-4 rounded-b-card bg-white px-4 py-4">
      {backHref ? (
        <Link
          href={backHref}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-border text-primary hover:bg-bg"
        >
          <Undo2 aria-hidden="true" className="size-6" />
          <span className="sr-only">Retour</span>
        </Link>
      ) : (
        <Image src="/brand/logo5-couleur.svg" alt="" width={44} height={44} />
      )}
      <h1 className="text-title-28">{title}</h1>
    </header>
  );
}
