ALTER TYPE "OrderChannel" ADD VALUE 'ORDER_DESK';
ALTER TABLE "Order" ALTER COLUMN "captainId" DROP NOT NULL,
  ADD COLUMN "cancelReason" TEXT,
  ADD COLUMN "statusChangedById" TEXT,
  ADD COLUMN "statusChangedAt" TIMESTAMP(3);
