import { MobileNav, type NavItem } from "@/components/nav/mobile-nav";
import { requireRole } from "@/lib/session";

const NAV: NavItem[] = [
  { href: "/association", label: "Lots", icon: "basket", exact: true },
  { href: "/association/reservations", label: "Réservations", icon: "calendar" },
  { href: "/association/profil", label: "Profil", icon: "user" },
];

export default async function AssociationLayout({ children }: LayoutProps<"/association">) {
  await requireRole("ASSOCIATION");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col pb-28">
      {children}
      <MobileNav items={NAV} hideOn={["/association/lots/"]} />
    </div>
  );
}
