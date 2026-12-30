-- US-ASSO-03 : code de retrait à 6 chiffres et poids / valeur constatés à la collecte.
ALTER TABLE "collection_voucher"
  ADD COLUMN "pickup_code" CHAR(6),
  ADD COLUMN "collected_weight_kg" DECIMAL(7,2),
  ADD COLUMN "collected_value_eur" DECIMAL(10,2);

-- Bons existants : un code tiré au hasard, puis la colonne devient obligatoire.
UPDATE "collection_voucher"
  SET "pickup_code" = lpad(floor(random() * 1000000)::int::text, 6, '0')
  WHERE "pickup_code" IS NULL;

ALTER TABLE "collection_voucher" ALTER COLUMN "pickup_code" SET NOT NULL;
