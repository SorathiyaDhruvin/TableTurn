
import { SeatingArea } from "@prisma/client";
import prisma from "../src/config/prisma";

// Type definitions
interface MenuChoice {
  name: string;
}

interface MenuPortion {
  name: string;
  open: number;
  ac: number;
}

interface MenuItem {
  code: string;
  name: string;
  category: string;
  station: string;
  sourceRemark: string | null;
  portions: MenuPortion[];
  choices: MenuChoice[];
}

async function main() {
  console.log("Starting database seeding...");

  // Create outlets
  const outlets = [
    "Murthal",
    "Panipat",
    "Karnal",
    "Ambala"
  ];

  for (const name of outlets) {
    await prisma.outlet.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }

  console.log("Outlets created successfully.");

  // Create kitchen stations
  const stations = [
    "Tandoor",
    "Kadhai",
    "Lassi"
  ];

  for (const name of stations) {
    await prisma.kitchenStation.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }

  console.log("Kitchen stations created successfully.");

  // Menu data
  const menu: MenuItem[] = [
    {
      code: "PR101",
      name: "ALOO PARATHA",
      category: "Paratha",
      station: "Tandoor",
      sourceRemark: null,
      portions: [
        {
          name: "Standard",
          open: 70,
          ac: 90
        }
      ],
      choices: []
    },
    {
      code: "PR116",
      name: "Paneer Butter Masala",
      category: "Curry",
      station: "Kadhai",
      sourceRemark: "Half row PR116; full row PR117",
      portions: [
        {
          name: "Half",
          open: 170,
          ac: 180
        },
        {
          name: "Full",
          open: 280,
          ac: 300
        }
      ],
      choices: []
    },
    {
      code: "PR139",
      name: "Kulhad Chai",
      category: "Drinks",
      station: "Lassi",
      sourceRemark: null,
      portions: [
        {
          name: "Standard",
          open: 40,
          ac: 60
        }
      ],
      choices: []
    }
  ];

  // Process menu items
  for (const item of menu) {
    const station = await prisma.kitchenStation.findUniqueOrThrow({
      where: {
        name: item.station
      }
    });

    const menuItem = await prisma.menuItem.upsert({
      where: {
        code: item.code
      },

      update: {
        name: item.name,
        category: item.category,
        stationId: station.id,
        active: true,
        sourceRemark: item.sourceRemark
      },

      create: {
        code: item.code,
        name: item.name,
        category: item.category,
        stationId: station.id,
        active: true,
        sourceRemark: item.sourceRemark
      }
    });

    // Create portions and prices
    for (const portionData of item.portions) {
      const portion = await prisma.menuPortion.upsert({
        where: {
          menuItemId_name: {
            menuItemId: menuItem.id,
            name: portionData.name
          }
        },

        update: {},

        create: {
          menuItemId: menuItem.id,
          name: portionData.name
        }
      });

      // Assign prices to all outlets
      for (const outletName of outlets) {
        const outlet = await prisma.outlet.findUniqueOrThrow({
          where: {
            name: outletName
          }
        });

        for (const area of [
          SeatingArea.OPEN,
          SeatingArea.AC
        ]) {
          const price =
            area === SeatingArea.OPEN
              ? portionData.open
              : portionData.ac;

          await prisma.menuItemPrice.upsert({
            where: {
              menuItemId_outletId_portionId_seatingArea: {
                menuItemId: menuItem.id,
                outletId: outlet.id,
                portionId: portion.id,
                seatingArea: area
              }
            },

            update: {
              price
            },

            create: {
              menuItemId: menuItem.id,
              outletId: outlet.id,
              portionId: portion.id,
              seatingArea: area,
              price
            }
          });
        }
      }
    }

    // All day availability
    const existingSlot = await prisma.menuTimeSlot.findFirst({
      where: {
        menuItemId: menuItem.id,
        name: "All Day"
      }
    });

    if (!existingSlot) {
      await prisma.menuTimeSlot.create({
        data: {
          menuItemId: menuItem.id,
          name: "All Day",
          startTime: "00:00",
          endTime: "23:59"
        }
      });
    }

    // Create menu choices
    for (const choice of item.choices) {
      const exists = await prisma.menuChoice.findFirst({
        where: {
          menuItemId: menuItem.id,
          name: choice.name
        }
      });

      if (!exists) {
        await prisma.menuChoice.create({
          data: {
            menuItemId: menuItem.id,
            name: choice.name,
            extraPrice: 0
          }
        });
      }
    }

    console.log(`Menu item processed: ${item.name}`);
  }

  console.log("--------------------------------");
  console.log("Seeding completed successfully!");
  console.log(`Total menu items: ${menu.length}`);
  console.log(`Total outlets: ${outlets.length}`);
  console.log("--------------------------------");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
