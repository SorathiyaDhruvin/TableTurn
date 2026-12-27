import { randomUUID } from "node:crypto";
import type { Prisma } from "../generated/prisma/client.js";

// Atomic running number per dhaba, business day and scope. The row lock taken
// by the upsert makes two orders arriving together get different numbers.
export async function nextNumber(
  tx: Prisma.TransactionClient,
  outletId: string,
  businessDate: string,
  scope: string,
): Promise<number> {
  const rows = await tx.$queryRaw<{ value: number }[]>`
    INSERT INTO "Counter" ("id", "outletId", "businessDate", "scope", "value")
    VALUES (${randomUUID()}, ${outletId}, ${businessDate}, ${scope}, 1)
    ON CONFLICT ("outletId", "businessDate", "scope")
    DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"`;
  const row = rows[0];
  if (!row) throw new Error("Counter did not return a value.");
  return row.value;
}
