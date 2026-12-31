"use client";

import { ServiceUnavailable } from "@/components/service-unavailable";

/** Erreur dans une page du profil coordination : API arrêtée ou incident (PS91-43). */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ServiceUnavailable error={error} retry={retry} homeHref="/coordination" />;
}
