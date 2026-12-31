"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

type Errors = { email?: string; password?: string; form?: string };

/** Ne suit que des chemins internes (pas de redirection ouverte vers un autre site). */
function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export function LoginForm({ next, notice }: { next: string | null; notice?: string | null }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const found: Errors = {};
    if (!email) found.email = "Saisissez votre adresse e-mail.";
    if (!password) found.password = "Saisissez votre mot de passe.";
    setErrors(found);
    if (found.email || found.password) {
      document.getElementById(found.email ? "email" : "password")?.focus();
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({ form: apiErrorMessage(res, body, "Connexion impossible. Réessayez.") });
        return;
      }
      router.replace(safeNext(next) ?? body.home);
      router.refresh();
    } catch {
      setErrors({ form: NETWORK_ERROR });
    } finally {
      setPending(false);
    }
  }

  return (
    // method="post" : si le JavaScript ne s'est pas chargé, le navigateur ne doit jamais
    // envoyer le mot de passe dans l'URL (historique, journaux du serveur) : voir PS91-39.
    <form method="post" noValidate onSubmit={onSubmit} className="flex w-full flex-col gap-6">
      <div role="alert" aria-live="assertive" className="empty:hidden">
        {errors.form || notice ? (
          <p className="rounded-card border-2 border-error bg-white p-4 font-bold text-error">
            {errors.form ?? notice}
          </p>
        ) : null}
      </div>

      <Field
        id="email"
        name="email"
        type="email"
        label="Adresse e-mail"
        autoComplete="email"
        inputMode="email"
        required
        error={errors.email}
      />
      <Field
        id="password"
        name="password"
        type={showPassword ? "text" : "password"}
        label="Mot de passe"
        autoComplete="current-password"
        required
        error={errors.password}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            className="min-h-12 shrink-0 rounded-full px-4 font-bold text-primary hover:bg-bg"
          >
            {showPassword ? "Masquer" : "Afficher"}
            <span className="sr-only"> le mot de passe</span>
          </button>
        }
      />

      <a
        href="/mot-de-passe-oublie"
        className="self-center font-bold text-primary underline underline-offset-4"
      >
        Mot de passe oublié ?
      </a>

      <div className="flex flex-col gap-3">
        <Button type="submit" block disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
        <a
          href="/inscription"
          className="inline-flex min-h-touch w-full items-center justify-center rounded-full border-2 border-primary bg-white px-6 font-bold text-primary hover:bg-bg"
        >
          Demander une inscription
        </a>
      </div>
    </form>
  );
}
