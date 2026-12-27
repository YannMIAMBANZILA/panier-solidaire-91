import { MobileNav, type NavItem } from "@/components/nav/mobile-nav";
import { requireRole } from "@/lib/session";

const NAV: NavItem[] = [
  { href: "/commerce", label: "Accueil", icon: "home", exact: true },
  { href: "/commerce/lots", label: "Mes lots", icon: "list" },
  { href: "/commerce/attestations", label: "Attestations", icon: "file" },
  { href: "/commerce/profil", label: "Profil", icon: "user" },
];

export default async function CommerceLayout({ children }: LayoutProps<"/commerce">) {
  await requireRole("COMMERCE");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col pb-28">
      {children}
      <MobileNav items={NAV} hideOn={["/commerce/nouveau-lot"]} />
    </div>
  );
}
