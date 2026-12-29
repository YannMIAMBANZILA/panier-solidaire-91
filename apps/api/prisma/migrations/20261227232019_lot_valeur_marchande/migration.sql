-- Valeur marchande HT d'un lot (US-COM-01), base des attestations de don (US-COORD-02).
-- Les lots déjà présents reçoivent 0 €, puis la colonne redevient obligatoire sans défaut.
ALTER TABLE "food_lot" ADD COLUMN "market_value_eur" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "food_lot" ALTER COLUMN "market_value_eur" DROP DEFAULT;
