import { randomInt } from "node:crypto";

/** Alphabet sans caractères ambigus (0/O, 1/I/L) : le code se lit à voix haute au commerce. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Numéro de bon de collecte, ex. « PS91-7K3QZ » (10 caractères, colonne VARCHAR(12)). */
export function newVoucherCode(): string {
  let suffix = "";
  for (let i = 0; i < 5; i += 1) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `PS91-${suffix}`;
}
