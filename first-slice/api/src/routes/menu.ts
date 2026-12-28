import { Router } from "express";
import { z } from "zod";
import { requireOutlet } from "../access.js";
import { requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { notFound } from "../errors.js";
import { setSoldOut, soldOutItems } from "../services/availability.js";

export const menuRouter = Router();

// Menu as sold now at this dhaba. Rates are in paise and include GST.
// First slice: the Murthal AC hall extra (decision DL-02) is not applied yet,
// so AC tables stay switched off until the pricing rule is built.
menuRouter.get("/outlets/:id/menu", async (req, res) => {
  const outlet = await requireOutlet(req.user!, String(req.params.id));

  const soldOut = await soldOutItems(outlet.id);
  const soldOutIds = new Set(soldOut.map((i) => i.id));

  const categories = await prisma.menuCategory.findMany({
    where: { companyId: outlet.companyId },
    orderBy: { sortOrder: "asc" },
    include: {
      items: {
        where: { active: true },
        orderBy: { sourceRow: "asc" },
        include: { portions: { include: { rates: true } } },
      },
    },
  });

  res.json({
    outletId: outlet.id,
    currency: "INR",
    ratesIncludeGst: true,
    // Only what is on sale at this dhaba now. Sold-out items are listed apart, so every
    // till and kitchen screen can show them, and no one can order them (decision DL-16).
    soldOut: soldOut.map((i) => ({ id: i.id, code: i.code, nameEn: i.nameEn, nameHi: i.nameHi })),
    categories: categories
      .map((c) => ({ ...c, items: c.items.filter((i) => !soldOutIds.has(i.id)) }))
      .filter((c) => c.items.length > 0)
      .map((c) => ({
        id: c.id,
        nameEn: c.nameEn,
        nameHi: c.nameHi,
        items: c.items.map((i) => ({
          id: i.id,
          code: i.code,
          nameEn: i.nameEn,
          nameHi: i.nameHi,
          station: i.stationCode,
          isMrp: i.isMrp,
          portions: i.portions.map((p) => ({
            id: p.id,
            name: p.portionName,
            ratesPaise: Object.fromEntries(p.rates.map((r) => [r.areaType, r.ratePaise])),
          })),
        })),
      })),
  });
});

menuRouter.get("/outlets/:id/tables", async (req, res) => {
  const outlet = await requireOutlet(req.user!, String(req.params.id));
  const tables = await prisma.diningTable.findMany({
    where: { outletId: outlet.id, active: true },
    orderBy: { tableNumber: "asc" },
    include: { area: true },
  });
  res.json({
    outletId: outlet.id,
    tables: tables.map((t) => ({ id: t.id, tableNumber: t.tableNumber, area: t.area.type })),
  });
});

// The sold-out switch. Shift managers and administrators only.
menuRouter.put("/outlets/:id/menu/:itemId/availability", requireRole("MANAGER", "ADMIN"), async (req, res) => {
  const user = req.user!;
  const outlet = await requireOutlet(user, String(req.params.id));
  const { soldOut } = z.object({ soldOut: z.boolean() }).parse(req.body);
  const item = await prisma.menuItem.findFirst({ where: { id: String(req.params.itemId), companyId: user.companyId } });
  if (!item) throw notFound("Item");
  const row = await setSoldOut(outlet.id, item.id, soldOut, user.id);
  res.json({ outletId: outlet.id, menuItemId: item.id, soldOut: row.isSoldOut, updatedAt: row.updatedAt });
});
