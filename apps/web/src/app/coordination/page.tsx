import { redirect } from "next/navigation";

/** L'accueil coordination est le suivi des lots (maquette E-COORD-02). */
export default function Page() {
  redirect("/coordination/lots");
}
