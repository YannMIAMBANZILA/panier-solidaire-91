/** Demande d'inscription en attente (US-COORD-01). */
export type Registration = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "COMMERCE" | "ASSOCIATION";
  createdAt: string;
  organization: {
    id: string;
    name: string;
    type: "DONOR_COMMERCE" | "BENEFICIARY_ASSO";
    siret: string | null;
    rnaNumber: string | null;
    address: string;
    postalCode: string;
    city: string;
    phone: string | null;
    hasColdVehicle: boolean;
  } | null;
};

/** « 552 341 678 00019 » : SIREN puis NIC, plus lisible pour la vérification. */
export const formatSiret = (s: string) =>
  s.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4");
