-- CreateEnum (if not exists)
DO $$ BEGIN
    CREATE TYPE "PaymentFrequency" AS ENUM ('MONTHLY', 'QUARTERLY', 'SEMI_ANNUALLY', 'ANNUALLY', 'BIANNUALLY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "paymentFrequency" "PaymentFrequency" NOT NULL DEFAULT 'MONTHLY';
ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "advancePaymentMonths" INTEGER NOT NULL DEFAULT 1;
