import { prisma } from "./db.js";
import { notFound } from "./errors.js";
import type { AuthUser } from "./auth.js";

// Every query is scoped by company. A person tied to one dhaba can only reach
// that dhaba. Anything else answers "not found".
export async function requireOutlet(user: Pick<AuthUser, "companyId" | "outletId">, outletId: string) {
  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, companyId: user.companyId, active: true },
  });
  if (!outlet || (user.outletId !== null && user.outletId !== outlet.id)) throw notFound("Dhaba");
  return outlet;
}
