-- The sold-out switch, per dhaba and per item.
CREATE TABLE "OutletAvailability" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "isSoldOut" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedById" TEXT,
    CONSTRAINT "OutletAvailability_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OutletAvailability_outletId_menuItemId_key" ON "OutletAvailability"("outletId", "menuItemId");

ALTER TABLE "OutletAvailability" ADD CONSTRAINT "OutletAvailability_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutletAvailability" ADD CONSTRAINT "OutletAvailability_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
