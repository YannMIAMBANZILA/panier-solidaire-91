-- CreateEnum
CREATE TYPE "Role" AS ENUM ('COMMERCE', 'ASSOCIATION', 'COORDINATION');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('DONOR_COMMERCE', 'BENEFICIARY_ASSO');

-- CreateEnum
CREATE TYPE "FoodCategory" AS ENUM ('DRY', 'FRESH', 'FROZEN');

-- CreateEnum
CREATE TYPE "ExpirationType" AS ENUM ('DLC', 'DDM');

-- CreateEnum
CREATE TYPE "LotStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'COLLECTED', 'CANCELLED', 'EXPIRED', 'CERTIFIED');

-- CreateTable
CREATE TABLE "organization" (
    "id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "type" "OrganizationType" NOT NULL,
    "siret" CHAR(14),
    "rna_number" VARCHAR(10),
    "address" VARCHAR(255) NOT NULL,
    "postal_code" CHAR(5) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "has_cold_vehicle" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_user" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "first_name" VARCHAR(80) NOT NULL,
    "last_name" VARCHAR(80) NOT NULL,
    "role" "Role" NOT NULL,
    "status" "AccountStatus" NOT NULL DEFAULT 'PENDING',
    "organization_id" UUID,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_lot" (
    "id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "weight_kg" DECIMAL(7,2) NOT NULL,
    "expiration_date" DATE NOT NULL,
    "expiration_type" "ExpirationType" NOT NULL,
    "pickup_start" TIMESTAMP(3) NOT NULL,
    "pickup_end" TIMESTAMP(3) NOT NULL,
    "notes" VARCHAR(500),
    "status" "LotStatus" NOT NULL DEFAULT 'AVAILABLE',
    "donor_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "food_lot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_voucher" (
    "id" UUID NOT NULL,
    "code" VARCHAR(12) NOT NULL,
    "lot_id" UUID NOT NULL,
    "association_id" UUID NOT NULL,
    "reserved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "collected_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "cancel_reason" VARCHAR(255),

    CONSTRAINT "collection_voucher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_certificate" (
    "id" UUID NOT NULL,
    "number" VARCHAR(20) NOT NULL,
    "voucher_id" UUID NOT NULL,
    "donor_id" UUID NOT NULL,
    "value_eur" DECIMAL(10,2) NOT NULL,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pdf_path" VARCHAR(255),

    CONSTRAINT "tax_certificate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organization_siret_key" ON "organization"("siret");

-- CreateIndex
CREATE UNIQUE INDEX "organization_rna_number_key" ON "organization"("rna_number");

-- CreateIndex
CREATE UNIQUE INDEX "app_user_email_key" ON "app_user"("email");

-- CreateIndex
CREATE INDEX "app_user_organization_id_idx" ON "app_user"("organization_id");

-- CreateIndex
CREATE INDEX "food_lot_status_expiration_date_idx" ON "food_lot"("status", "expiration_date");

-- CreateIndex
CREATE INDEX "food_lot_donor_id_idx" ON "food_lot"("donor_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_voucher_code_key" ON "collection_voucher"("code");

-- CreateIndex
CREATE UNIQUE INDEX "collection_voucher_lot_id_key" ON "collection_voucher"("lot_id");

-- CreateIndex
CREATE INDEX "collection_voucher_association_id_idx" ON "collection_voucher"("association_id");

-- CreateIndex
CREATE UNIQUE INDEX "tax_certificate_number_key" ON "tax_certificate"("number");

-- CreateIndex
CREATE UNIQUE INDEX "tax_certificate_voucher_id_key" ON "tax_certificate"("voucher_id");

-- CreateIndex
CREATE INDEX "tax_certificate_donor_id_idx" ON "tax_certificate"("donor_id");

-- AddForeignKey
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_lot" ADD CONSTRAINT "food_lot_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_voucher" ADD CONSTRAINT "collection_voucher_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "food_lot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_voucher" ADD CONSTRAINT "collection_voucher_association_id_fkey" FOREIGN KEY ("association_id") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_certificate" ADD CONSTRAINT "tax_certificate_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "collection_voucher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_certificate" ADD CONSTRAINT "tax_certificate_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
