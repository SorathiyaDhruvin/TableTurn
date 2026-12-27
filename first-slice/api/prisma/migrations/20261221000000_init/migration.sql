-- TableTurn Release 1.0, first slice. Initial schema.
-- Written to match prisma/schema.prisma. After the first `prisma migrate deploy`
-- on a machine with network access, run `prisma migrate diff` to confirm no drift.

CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'CASHIER', 'CAPTAIN', 'KITCHEN_STATION', 'VIEWER');
CREATE TYPE "AreaType" AS ENUM ('OPEN', 'AC');
CREATE TYPE "StationCode" AS ENUM ('TANDOOR', 'MAIN', 'HALWAI', 'CHAI');
CREATE TYPE "PortionName" AS ENUM ('HALF', 'FULL', 'STANDARD');
CREATE TYPE "OrderChannel" AS ENUM ('COUNTER', 'CAPTAIN', 'TABLE_QR');
CREATE TYPE "TicketStatus" AS ENUM ('WAITING', 'READY', 'CANCELLED');

CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Outlet" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Outlet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SeatingArea" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "type" "AreaType" NOT NULL,
    CONSTRAINT "SeatingArea_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiningTable" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "tableNumber" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "DiningTable_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Station" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "code" "StationCode" NOT NULL,
    "displayNameEn" TEXT NOT NULL,
    "displayNameHi" TEXT NOT NULL,
    CONSTRAINT "Station_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT,
    "stationId" TEXT,
    "name" TEXT NOT NULL,
    "loginId" TEXT NOT NULL,
    "credentialHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MenuCategory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameHi" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "MenuCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MenuItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "sourceCode" TEXT NOT NULL,
    "sourceRow" INTEGER NOT NULL,
    "nameEn" TEXT,
    "nameHi" TEXT,
    "categoryId" TEXT NOT NULL,
    "stationCode" "StationCode",
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isMrp" BOOLEAN NOT NULL DEFAULT false,
    "mrpPaise" INTEGER,
    CONSTRAINT "MenuItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MenuPortion" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "portionName" "PortionName" NOT NULL,
    "sourceCode" TEXT NOT NULL,
    CONSTRAINT "MenuPortion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PortionRate" (
    "id" TEXT NOT NULL,
    "portionId" TEXT NOT NULL,
    "areaType" "AreaType" NOT NULL,
    "ratePaise" INTEGER NOT NULL,
    CONSTRAINT "PortionRate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "captainId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "channel" "OrderChannel" NOT NULL DEFAULT 'CAPTAIN',
    "clientOrderId" TEXT NOT NULL,
    "businessDate" TEXT NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PLACED',
    "totalPaise" INTEGER NOT NULL,
    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "portionId" TEXT NOT NULL,
    "nameEnSnapshot" TEXT,
    "nameHiSnapshot" TEXT,
    "portionSnapshot" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "ratePaiseSnapshot" INTEGER NOT NULL,
    "lineTotalPaise" INTEGER NOT NULL,
    "note" TEXT,
    "stationCode" "StationCode",
    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "KitchenTicket" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "stationCode" "StationCode" NOT NULL,
    "businessDate" TEXT NOT NULL,
    "sequenceNo" INTEGER NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'WAITING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readyAt" TIMESTAMP(3),
    CONSTRAINT "KitchenTicket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Counter" (
    "id" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "businessDate" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Counter_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Outlet_companyId_code_key" ON "Outlet"("companyId", "code");
CREATE UNIQUE INDEX "SeatingArea_outletId_type_key" ON "SeatingArea"("outletId", "type");
CREATE UNIQUE INDEX "DiningTable_outletId_tableNumber_key" ON "DiningTable"("outletId", "tableNumber");
CREATE UNIQUE INDEX "Station_outletId_code_key" ON "Station"("outletId", "code");
CREATE UNIQUE INDEX "User_loginId_key" ON "User"("loginId");
CREATE UNIQUE INDEX "MenuItem_companyId_code_key" ON "MenuItem"("companyId", "code");
CREATE UNIQUE INDEX "MenuPortion_menuItemId_portionName_key" ON "MenuPortion"("menuItemId", "portionName");
CREATE UNIQUE INDEX "PortionRate_portionId_areaType_key" ON "PortionRate"("portionId", "areaType");
CREATE UNIQUE INDEX "Order_outletId_clientOrderId_key" ON "Order"("outletId", "clientOrderId");
CREATE UNIQUE INDEX "Order_outletId_orderNumber_key" ON "Order"("outletId", "orderNumber");
CREATE INDEX "Order_outletId_businessDate_idx" ON "Order"("outletId", "businessDate");
CREATE UNIQUE INDEX "KitchenTicket_orderItemId_key" ON "KitchenTicket"("orderItemId");
CREATE UNIQUE INDEX "KitchenTicket_outletId_stationCode_businessDate_sequenceNo_key" ON "KitchenTicket"("outletId", "stationCode", "businessDate", "sequenceNo");
CREATE INDEX "KitchenTicket_outletId_stationCode_status_sequenceNo_idx" ON "KitchenTicket"("outletId", "stationCode", "status", "sequenceNo");
CREATE UNIQUE INDEX "Counter_outletId_businessDate_scope_key" ON "Counter"("outletId", "businessDate", "scope");

ALTER TABLE "Outlet" ADD CONSTRAINT "Outlet_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SeatingArea" ADD CONSTRAINT "SeatingArea_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DiningTable" ADD CONSTRAINT "DiningTable_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DiningTable" ADD CONSTRAINT "DiningTable_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "SeatingArea"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Station" ADD CONSTRAINT "Station_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "User" ADD CONSTRAINT "User_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "Station"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MenuCategory" ADD CONSTRAINT "MenuCategory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "MenuCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MenuPortion" ADD CONSTRAINT "MenuPortion_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PortionRate" ADD CONSTRAINT "PortionRate_portionId_fkey" FOREIGN KEY ("portionId") REFERENCES "MenuPortion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "DiningTable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_captainId_fkey" FOREIGN KEY ("captainId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_portionId_fkey" FOREIGN KEY ("portionId") REFERENCES "MenuPortion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "KitchenTicket" ADD CONSTRAINT "KitchenTicket_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KitchenTicket" ADD CONSTRAINT "KitchenTicket_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KitchenTicket" ADD CONSTRAINT "KitchenTicket_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Counter" ADD CONSTRAINT "Counter_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
