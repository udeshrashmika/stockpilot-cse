-- CreateTable
CREATE TABLE "MarketPrice" (
    "id" TEXT NOT NULL,
    "lastPrice" DECIMAL(18,4) NOT NULL,
    "previousClose" DECIMAL(18,4),
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "asOf" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "securityId" TEXT NOT NULL,

    CONSTRAINT "MarketPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MarketPrice_securityId_idx" ON "MarketPrice"("securityId");

-- CreateIndex
CREATE INDEX "MarketPrice_asOf_idx" ON "MarketPrice"("asOf");

-- CreateIndex
CREATE INDEX "MarketPrice_securityId_asOf_idx" ON "MarketPrice"("securityId", "asOf");

-- CreateIndex
CREATE UNIQUE INDEX "MarketPrice_securityId_asOf_key" ON "MarketPrice"("securityId", "asOf");

-- AddForeignKey
ALTER TABLE "MarketPrice" ADD CONSTRAINT "MarketPrice_securityId_fkey" FOREIGN KEY ("securityId") REFERENCES "Security"("id") ON DELETE CASCADE ON UPDATE CASCADE;
