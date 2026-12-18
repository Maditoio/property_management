/*
  Warnings:

  - You are about to drop the column `attemptCount` on the `payment_email_queue` table. All the data in the column will be lost.
  - You are about to drop the column `lastError` on the `payment_email_queue` table. All the data in the column will be lost.
  - You are about to drop the column `sentAt` on the `payment_email_queue` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "payment_email_queue_createdAt_idx";

-- AlterTable
ALTER TABLE "payment_email_queue" DROP COLUMN "attemptCount",
DROP COLUMN "lastError",
DROP COLUMN "sentAt",
ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error" TEXT,
ADD COLUMN     "nextRetryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "payment_email_queue_nextRetryAt_idx" ON "payment_email_queue"("nextRetryAt");
