import Image from "next/image";
import Link from "next/link";
import { Undo2 } from "lucide-react";

const BACK =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-border text-primary hover:bg-bg";

/**
 * En-tête blanc des écrans mobiles : logo ou bouton retour (cercle de 48 px) + titre.
 * `onBack` remplace le lien par un bouton : dans un parcours en étapes, la flèche revient
 * à l'étape précédente au lieu de quitter le parcours.
 */
export function PageHeader({
  title,
  backHref,
  onBack,
  backLabel = "Retour",
}: {
  title: string;
  backHref?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  const icon = <Undo2 aria-hidden="true" className="size-6" />;
  return (
    <header className="flex items-center gap-4 rounded-b-card bg-white px-4 py-4">
      {onBack ? (
        <button type="button" onClick={onBack} className={BACK}>
          {icon}
          <span className="sr-only">{backLabel}</span>
        </button>
      ) : backHref ? (
        <Link href={backHref} className={BACK}>
          {icon}
          <span className="sr-only">{backLabel}</span>
        </Link>
      ) : (
        <Image src="/brand/logo5-couleur.svg" alt="" width={44} height={44} />
      )}
      <h1 className="text-title-28">{title}</h1>
    </header>
  );
}
