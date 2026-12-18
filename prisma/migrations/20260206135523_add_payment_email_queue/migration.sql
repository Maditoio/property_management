-- CreateTable
CREATE TABLE "payment_email_queue" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tenantName" TEXT NOT NULL,
    "tenantEmail" TEXT NOT NULL,
    "propertyName" TEXT NOT NULL,
    "unitName" TEXT NOT NULL,
    "amountPaid" DOUBLE PRECISION NOT NULL,
    "paidDate" TIMESTAMP(3) NOT NULL,
    "paymentType" TEXT NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "lastAttemptAt" TIMESTAMP(3),
    "lastError" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_email_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payment_email_queue_status_idx" ON "payment_email_queue"("status");

-- CreateIndex
CREATE INDEX "payment_email_queue_tenantId_idx" ON "payment_email_queue"("tenantId");

-- CreateIndex
CREATE INDEX "payment_email_queue_createdAt_idx" ON "payment_email_queue"("createdAt");
