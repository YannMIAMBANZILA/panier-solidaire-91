"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChartColumn, FileText, ListChecks, LogOut, UserPlus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; badge?: number };

/**
 * Menu latéral de la coordination (maquettes E-COORD-02 et 02b) : au repos, une colonne
 * d'icônes de 88 px ; au survol ou au focus clavier, il se déploie à 240 px et pousse le
 * contenu (pas de superposition). Élément actif en pilule claire avec aria-current.
 */
export function CoordinationSidebar({
  pending,
  firstName,
}: {
  pending: number;
  firstName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const items: Item[] = [
    { href: "/coordination/lots", label: "Suivi des lots", icon: ListChecks },
    {
      href: "/coordination/inscriptions",
      label: pending > 0 ? `Inscriptions (${pending})` : "Inscriptions",
      icon: UserPlus,
      badge: pending,
    },
    { href: "/coordination/attestations", label: "Attestations", icon: FileText },
    { href: "/coordination/bilan", label: "Bilan d'impact", icon: ChartColumn },
  ];

  const row =
    "flex min-h-14 items-center gap-3 rounded-card px-[14px] font-bold text-white whitespace-nowrap";
  const label = "hidden group-hover:inline group-focus-within:inline";

  return (
    <nav
      aria-label="Navigation principale"
      className="group sticky top-0 flex h-screen w-[88px] shrink-0 flex-col gap-2 overflow-hidden bg-primary px-4 py-6 transition-[width] duration-200 hover:w-60 focus-within:w-60 motion-reduce:transition-none"
    >
      <Link
        href="/coordination/lots"
        className="mb-6 flex h-12 shrink-0 items-center gap-3 px-1 text-white"
      >
        <Image
          src="/brand/logo5-blanc-sur-vert.svg"
          alt=""
          width={48}
          height={48}
          className="shrink-0"
        />
        <span className={cn(label, "font-heading text-[20px] leading-6 whitespace-nowrap")}>
          Le Panier
          <br />
          Solidaire 91
        </span>
        <span className="sr-only group-hover:hidden group-focus-within:hidden">
          Le Panier Solidaire 91
        </span>
      </Link>

      <ul className="flex flex-col gap-2">
        {items.map(({ href, label: text, icon: Icon, badge }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                title={text}
                aria-current={active ? "page" : undefined}
                className={cn(row, active ? "bg-white/15" : "hover:bg-white/10")}
              >
                <span className="relative shrink-0">
                  <Icon aria-hidden="true" className="size-6" />
                  {badge ? (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 size-2.5 rounded-full bg-yellow group-hover:hidden group-focus-within:hidden"
                    />
                  ) : null}
                </span>
                <span className={label}>{text}</span>
                <span className="sr-only group-hover:hidden group-focus-within:hidden">{text}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className={cn(label, "mt-auto px-1 text-caption whitespace-nowrap text-white/85")}>
        {firstName} · Coordination
      </p>
      <button
        type="button"
        disabled={leaving}
        title="Se déconnecter"
        onClick={async () => {
          setLeaving(true);
          await fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => null);
          router.replace("/connexion");
          router.refresh();
        }}
        className={cn(
          row,
          "mt-auto border-2 px-3 border-white/60 group-hover:mt-0 group-focus-within:mt-0 hover:bg-white/10",
        )}
      >
        <LogOut aria-hidden="true" className="size-6 shrink-0" />
        <span className={label}>Se déconnecter</span>
        <span className="sr-only group-hover:hidden group-focus-within:hidden">Se déconnecter</span>
      </button>
    </nav>
  );
}
