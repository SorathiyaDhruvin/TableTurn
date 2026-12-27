import { Router } from "express";
import { requireOutlet } from "../access.js";
import { prisma } from "../db.js";

export const menuRouter = Router();

// Menu as sold now at this dhaba. Rates are in paise and include GST.
// First slice: the Murthal AC hall extra (decision DL-02) is not applied yet,
// so AC tables stay switched off until the pricing rule is built.
menuRouter.get("/outlets/:id/menu", async (req, res) => {
  const outlet = await requireOutlet(req.user!, String(req.params.id));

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
    categories: categories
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
