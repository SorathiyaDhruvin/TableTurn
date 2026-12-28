import { prisma } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";

// One lock per dhaba. Orders take it shared, so any number of orders run together.
// Changing the switch takes it exclusive, so it waits for the orders in progress and
// holds back new ones until it is saved. That is what makes "sold out" exact:
// no order for an item is accepted after the switch has been saved.
export const availabilityLockKey = (outletId: string) => `availability:${outletId}`;

export async function lockAvailabilityShared(tx: Prisma.TransactionClient, outletId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext(${availabilityLockKey(outletId)}))`;
}

export async function setSoldOut(outletId: string, menuItemId: string, isSoldOut: boolean, userId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${availabilityLockKey(outletId)}))`;
    return tx.outletAvailability.upsert({
      where: { outletId_menuItemId: { outletId, menuItemId } },
      create: { outletId, menuItemId, isSoldOut, updatedById: userId },
      update: { isSoldOut, updatedById: userId },
    });
  });
}

export async function soldOutItems(outletId: string) {
  const rows = await prisma.outletAvailability.findMany({
    where: { outletId, isSoldOut: true },
    include: { menuItem: true },
    orderBy: { menuItem: { sourceRow: "asc" } },
  });
  return rows.map((r) => r.menuItem);
}
