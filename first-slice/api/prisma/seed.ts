// Demo data for the first slice: Pind Rasoi, the Murthal dhaba, a few real rows
// of the client's menu file, and one login per role. DEMO LOGINS ONLY.
// Never run this against a real installation.
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import type { AreaType, PortionName, StationCode } from "../src/generated/prisma/enums.js";

interface SeedItem {
  sourceRow: number; // row in the MENU sheet of PIND_RASOI_MENU_RATES_DEC.xlsx (row 1 is the header)
  code: string;
  category: string;
  nameEn: string | null; // a name the file does not have stays empty (decision DL-06)
  nameHi: string | null;
  station: StationCode | null; // from the proposed alias map (assumptions A-09, A-10)
  portion: PortionName;
  openRupees: number;
  acRupees: number;
}

const ITEMS: SeedItem[] = [
  { sourceRow: 60, code: "PR101", category: "Paratha", nameEn: "ALOO PARATHA", nameHi: null, station: "TANDOOR", portion: "STANDARD", openRupees: 70, acRupees: 90 },
  { sourceRow: 65, code: "PR108", category: "Tandoor", nameEn: "TANDOORI ROTI", nameHi: null, station: "TANDOOR", portion: "STANDARD", openRupees: 20, acRupees: 30 },
  { sourceRow: 4, code: "PR111", category: "Curry", nameEn: "DAL MAKHANI", nameHi: null, station: "MAIN", portion: "STANDARD", openRupees: 220, acRupees: 230 },
  { sourceRow: 11, code: "PR116", category: "Curry", nameEn: "Paneer Butter Masala", nameHi: "पनीर बटर मसाला", station: "MAIN", portion: "HALF", openRupees: 170, acRupees: 180 },
  { sourceRow: 3, code: "PR117", category: "Curry", nameEn: "PANEER BUTTER MASALA", nameHi: null, station: "MAIN", portion: "FULL", openRupees: 280, acRupees: 300 },
  { sourceRow: 5, code: "PR133", category: "Fry", nameEn: "MIX PAKORA", nameHi: null, station: "HALWAI", portion: "STANDARD", openRupees: 140, acRupees: 160 },
  { sourceRow: 2, code: "PR139", category: "Drinks", nameEn: "Kulhad Chai", nameHi: null, station: "CHAI", portion: "STANDARD", openRupees: 40, acRupees: 60 },
  { sourceRow: 16, code: "PR145", category: "Thali", nameEn: "Dhaba Thali", nameHi: null, station: "MAIN", portion: "STANDARD", openRupees: 280, acRupees: 290 },
  // Sold at the counter: no kitchen ticket.
  { sourceRow: 14, code: "PR136", category: "Drinks", nameEn: "LASSI SALTED", nameHi: null, station: null, portion: "STANDARD", openRupees: 70, acRupees: 70 },
];

const STATIONS: { code: StationCode; en: string; hi: string }[] = [
  { code: "TANDOOR", en: "Tandoor", hi: "तंदूर" },
  { code: "MAIN", en: "Main kitchen", hi: "मुख्य रसोई" },
  { code: "HALWAI", en: "Halwai", hi: "हलवाई" },
  { code: "CHAI", en: "Chai counter", hi: "चाय काउंटर" },
];

export const DEMO_LOGINS = {
  admin: { loginId: "admin", secret: "admin-demo-1" },
  manager: { loginId: "manager1", secret: "manager-demo-1" },
  cashier: { loginId: "cashier1", secret: "cashier-demo-1" },
  viewer: { loginId: "viewer1", secret: "viewer-demo-1" },
  captain: { loginId: "sonu", secret: "1234" },
  tandoor: { loginId: "tandoor1", secret: "tandoor-demo-1" },
  main: { loginId: "main1", secret: "main-demo-1" },
  halwai: { loginId: "halwai1", secret: "halwai-demo-1" },
  chai: { loginId: "chai1", secret: "chai-demo-1" },
};

export async function seed(prisma: PrismaClient, rounds = Number(process.env.BCRYPT_ROUNDS ?? 12)) {
  const company = await prisma.company.create({ data: { name: "Pind Rasoi Highway Dhabas Pvt. Ltd." } });
  const outlet = await prisma.outlet.create({
    data: { companyId: company.id, code: "MUR", name: "Murthal" },
  });

  const open = await prisma.seatingArea.create({ data: { outletId: outlet.id, type: "OPEN" } });
  const ac = await prisma.seatingArea.create({ data: { outletId: outlet.id, type: "AC" } });
  // Open tables 1 to 40 are in use. AC hall tables 41 to 60 stay switched off until the
  // Murthal AC extra (decision DL-02) is built as a pricing rule.
  await prisma.diningTable.createMany({
    data: Array.from({ length: 60 }, (_, i) => ({
      outletId: outlet.id,
      areaId: i < 40 ? open.id : ac.id,
      tableNumber: i + 1,
      active: i < 40,
    })),
  });

  const stations = new Map<StationCode, string>();
  for (const s of STATIONS) {
    const row = await prisma.station.create({
      data: { outletId: outlet.id, code: s.code, displayNameEn: s.en, displayNameHi: s.hi },
    });
    stations.set(s.code, row.id);
  }

  const hash = (secret: string) => bcrypt.hashSync(secret, rounds);
  const mkUser = (
    name: string,
    login: { loginId: string; secret: string },
    role: "ADMIN" | "MANAGER" | "CASHIER" | "CAPTAIN" | "KITCHEN_STATION" | "VIEWER",
    extra: { outletId?: string; stationId?: string } = {},
  ) =>
    prisma.user.create({
      data: { companyId: company.id, name, loginId: login.loginId, credentialHash: hash(login.secret), role, ...extra },
    });

  await mkUser("Admin (demo)", DEMO_LOGINS.admin, "ADMIN");
  await mkUser("Shift manager (demo)", DEMO_LOGINS.manager, "MANAGER", { outletId: outlet.id });
  await mkUser("Cashier (demo)", DEMO_LOGINS.cashier, "CASHIER", { outletId: outlet.id });
  await mkUser("Accounts viewer (demo)", DEMO_LOGINS.viewer, "VIEWER");
  await mkUser("Sonu", DEMO_LOGINS.captain, "CAPTAIN", { outletId: outlet.id });
  for (const key of ["tandoor", "main", "halwai", "chai"] as const) {
    const code = key.toUpperCase() as StationCode;
    await mkUser(`${key} screen (demo)`, DEMO_LOGINS[key], "KITCHEN_STATION", {
      outletId: outlet.id,
      stationId: stations.get(code)!,
    });
  }

  const categories = new Map<string, string>();
  for (const [index, name] of [...new Set(ITEMS.map((i) => i.category))].entries()) {
    const row = await prisma.menuCategory.create({ data: { companyId: company.id, nameEn: name, sortOrder: index } });
    categories.set(name, row.id);
  }

  for (const item of ITEMS) {
    const rates: { areaType: AreaType; ratePaise: number }[] = [
      { areaType: "OPEN", ratePaise: item.openRupees * 100 },
      { areaType: "AC", ratePaise: item.acRupees * 100 },
    ];
    await prisma.menuItem.create({
      data: {
        companyId: company.id,
        code: item.code,
        sourceCode: item.code,
        sourceRow: item.sourceRow,
        nameEn: item.nameEn,
        nameHi: item.nameHi,
        categoryId: categories.get(item.category)!,
        stationCode: item.station,
        portions: {
          create: { portionName: item.portion, sourceCode: item.code, rates: { create: rates } },
        },
      },
    });
  }

  return { companyId: company.id, outletId: outlet.id };
}

// npm run seed
if (process.argv[1]?.endsWith("seed.ts")) {
  if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO !== "1") {
    throw new Error("Refusing to seed demo logins in production.");
  }
  const { prisma } = await import("../src/db.js");
  const existing = await prisma.company.count();
  if (existing > 0) {
    console.log("Database already has data. Nothing seeded.");
  } else {
    const ids = await seed(prisma);
    console.log("Seeded demo data:", ids);
    console.log("Demo logins:", Object.values(DEMO_LOGINS).map((l) => l.loginId).join(", "));
  }
  await prisma.$disconnect();
}
