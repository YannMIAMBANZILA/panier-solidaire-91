"use client";

import { ServiceUnavailable } from "@/components/service-unavailable";

/** Erreur dans une page du profil association : API arrêtée ou incident (PS91-43). */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ServiceUnavailable error={error} retry={retry} homeHref="/association" />;
}
