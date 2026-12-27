"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => null);
        router.replace("/connexion");
        router.refresh();
      }}
    >
      <LogOut aria-hidden="true" className="size-5" />
      Se déconnecter
    </Button>
  );
}
