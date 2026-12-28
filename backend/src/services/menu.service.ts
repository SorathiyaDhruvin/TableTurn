
import prisma from "../config/prisma";

export async function getOutletMenu(outletId: string) {
  return prisma.menuItem.findMany({
    where: {
      active: true,
      prices: {
        some: { outletId }
      }
    },
    include: {
      station: true,
      portions: {
        include: {
          prices: {
            where: { outletId },
            include: {
              outlet: true
            }
          }
        }
      },
      choices: true,
      timeSlots: true
    },
    orderBy: {
      name: "asc"
    }
  });
}

export async function getMenuItemById(id: string) {
  return prisma.menuItem.findUnique({
    where: { id },
    include: {
      station: true,
      portions: {
        include: {
          prices: {
            include: {
              outlet: true
            }
          }
        }
      },
      choices: true,
      timeSlots: true
    }
  });
}
