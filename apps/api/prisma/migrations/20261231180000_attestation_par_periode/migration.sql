-- US-COORD-02 : une attestation couvre désormais tous les bons d'un commerce sur une période
-- (et non plus un seul bon). Les attestations existantes sont reprises telles quelles.

ALTER TABLE "collection_voucher" ADD COLUMN "certificate_id" UUID;

ALTER TABLE "tax_certificate"
  ADD COLUMN "issued_by_id" UUID,
  ADD COLUMN "period_start" DATE,
  ADD COLUMN "period_end" DATE,
  ADD COLUMN "weight_kg" DECIMAL(9,2);

-- Reprise : chaque ancienne attestation pointe vers son bon, période = jour de la collecte.
UPDATE "collection_voucher" v
  SET "certificate_id" = t."id"
  FROM "tax_certificate" t
  WHERE t."voucher_id" = v."id";

UPDATE "tax_certificate" t
  SET "period_start" = COALESCE(v."collected_at", t."issued_at")::date,
      "period_end"   = COALESCE(v."collected_at", t."issued_at")::date,
      "weight_kg"    = COALESCE(v."collected_weight_kg", l."weight_kg")
  FROM "collection_voucher" v
  JOIN "food_lot" l ON l."id" = v."lot_id"
  WHERE t."voucher_id" = v."id";

ALTER TABLE "tax_certificate"
  ALTER COLUMN "period_start" SET NOT NULL,
  ALTER COLUMN "period_end" SET NOT NULL,
  ALTER COLUMN "weight_kg" SET NOT NULL;

ALTER TABLE "tax_certificate" DROP CONSTRAINT "tax_certificate_voucher_id_fkey";
DROP INDEX "tax_certificate_voucher_id_key";
ALTER TABLE "tax_certificate" DROP COLUMN "voucher_id";

CREATE INDEX "collection_voucher_certificate_id_idx" ON "collection_voucher"("certificate_id");

ALTER TABLE "collection_voucher" ADD CONSTRAINT "collection_voucher_certificate_id_fkey"
  FOREIGN KEY ("certificate_id") REFERENCES "tax_certificate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tax_certificate" ADD CONSTRAINT "tax_certificate_issued_by_id_fkey"
  FOREIGN KEY ("issued_by_id") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
