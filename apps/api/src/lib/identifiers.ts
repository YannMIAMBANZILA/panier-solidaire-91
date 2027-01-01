/**
 * Identifiants légaux des structures (US-AUTH-02).
 * - SIRET : 14 chiffres, clé de Luhn (SIREN 9 chiffres + NIC 5 chiffres). Exception INSEE :
 *   les établissements de La Poste (SIREN 356 000 000) peuvent avoir à la place une somme
 *   des chiffres multiple de 5 (le siège, 356 000 000 00048, respecte Luhn).
 * - RNA : « W » suivi de 9 chiffres (répertoire national des associations).
 * Les espaces et points saisis pour la lisibilité sont retirés avant le contrôle.
 */

export const normalizeIdentifier = (raw: string) => raw.replace(/[\s.]/g, "").toUpperCase();

export function isValidSiret(raw: string): boolean {
  const siret = normalizeIdentifier(raw);
  if (!/^\d{14}$/.test(siret)) return false;
  const digits = [...siret].map(Number);
  if (luhn(digits)) return true;
  return siret.startsWith("356000000") && digits.reduce((sum, d) => sum + d, 0) % 5 === 0;
}

function luhn(digits: number[]): boolean {
  // Luhn : en partant de la droite, un chiffre sur deux est doublé (9 retranché au-delà de 9).
  const sum = digits.reduceRight((acc, d, i) => {
    const fromRight = digits.length - 1 - i;
    const v = fromRight % 2 === 1 ? d * 2 : d;
    return acc + (v > 9 ? v - 9 : v);
  }, 0);
  return sum % 10 === 0;
}

export function isValidRna(raw: string): boolean {
  return /^W\d{9}$/.test(normalizeIdentifier(raw));
}
