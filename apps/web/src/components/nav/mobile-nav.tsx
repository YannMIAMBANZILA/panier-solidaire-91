"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  FileText,
  House,
  ListChecks,
  ShoppingBasket,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  home: House,
  list: ListChecks,
  file: FileText,
  user: UserRound,
  basket: ShoppingBasket,
  calendar: CalendarCheck,
} satisfies Record<string, LucideIcon>;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

/**
 * Barre de navigation basse (commerce, association) : fond vert, séparée du contenu
 * par un rayon de 28 px, icône + libellé, élément actif en pilule claire avec aria-current.
 */
export function MobileNav({ items, hideOn = [] }: { items: NavItem[]; hideOn?: string[] }) {
  const pathname = usePathname();
  // Masquée pendant un parcours guidé (la barre d'actions du parcours prend sa place).
  // La réserve de place sous le contenu n'existe que si la barre est affichée : sinon la barre
  // d'actions d'un parcours (bouton « Suivant ») remontait de 112 px au-dessus du bas d'écran.
  if (hideOn.some((p) => pathname.startsWith(p))) return null;
  return (
    <>
      <div aria-hidden="true" className="h-28 shrink-0" />
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-3xl rounded-t-[28px] bg-primary px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <ul className="grid auto-cols-fr grid-flow-col gap-1">
          {items.map(({ href, label, icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            const Icon = ICONS[icon];
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-touch flex-col items-center justify-center gap-1 rounded-[20px] px-2 py-2 text-caption font-bold text-white",
                    active ? "bg-white/20" : "hover:bg-white/10",
                  )}
                >
                  <Icon aria-hidden="true" className="size-6" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
