import { CoordinationSidebar } from "@/components/nav/coordination-sidebar";
import { apiGet } from "@/lib/api";
import { requireRole } from "@/lib/session";

/** Gabarit coordination (poste de travail) : menu latéral + contenu arrondi contre le menu. */
export default async function CoordinationLayout({ children }: LayoutProps<"/coordination">) {
  const session = await requireRole("COORDINATION");
  const { pending } = await apiGet<{ pending: number }>("/coordination/registrations/count");
  return (
    <div className="flex min-h-screen flex-1 bg-primary">
      <CoordinationSidebar pending={pending} firstName={session.firstName} />
      <div className="min-w-0 flex-1 rounded-l-[40px] bg-bg">{children}</div>
    </div>
  );
}
