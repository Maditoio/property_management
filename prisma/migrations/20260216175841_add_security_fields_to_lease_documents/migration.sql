-- AlterTable
ALTER TABLE "lease_documents" ADD COLUMN     "fileHash" TEXT,
ADD COLUMN     "scannedAt" TIMESTAMP(3),
ADD COLUMN     "securityScanned" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "lease_documents_securityScanned_idx" ON "lease_documents"("securityScanned");
