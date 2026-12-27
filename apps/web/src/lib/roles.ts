export type Role = "COMMERCE" | "ASSOCIATION" | "COORDINATION";

export const HOME_BY_ROLE: Record<Role, string> = {
  COMMERCE: "/commerce",
  ASSOCIATION: "/association",
  COORDINATION: "/coordination",
};

export const ROLE_LABEL: Record<Role, string> = {
  COMMERCE: "Commerce donateur",
  ASSOCIATION: "Association",
  COORDINATION: "Coordination",
};

/** Profil qui a le droit d'ouvrir un chemin, ou null pour une page publique. */
export function roleForPath(pathname: string): Role | null {
  for (const [role, home] of Object.entries(HOME_BY_ROLE) as [Role, string][]) {
    if (pathname === home || pathname.startsWith(`${home}/`)) return role;
  }
  return null;
}
