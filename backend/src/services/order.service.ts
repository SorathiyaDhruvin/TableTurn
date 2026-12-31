
import prisma from "../config/prisma";
import { Prisma } from "@prisma/client";
import { publishKitchenTicket } from "./kitchen.service";

interface CreateOrderItemInput {
  menuItemId: string;
  portionId: string;
  quantity: number;
  seatingArea: "OPEN" | "AC";
  note?: string;
}

interface CreateOrderInput {
  outletId: string;
  items: CreateOrderItemInput[];
}

export async function createOrder(data: CreateOrderInput) {
  if (!data.outletId || !data.items?.length) {
    throw new Error("Outlet and order items are required");
  }

  for (const item of data.items) {
    if (
      !item.menuItemId ||
      !item.portionId ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      !["OPEN", "AC"].includes(item.seatingArea)
    ) {
      throw new Error("Invalid order item");
    }
  }

  const outlet = await prisma.outlet.findUnique({
    where: { id: data.outletId },
  });

  if (!outlet) {
    throw new Error("Outlet not found");
  }

  const created = await prisma.$transaction(async (tx) => {
    const preparedItems = [];

    let total = new Prisma.Decimal(0);

    for (const item of data.items) {
      const menuItem = await tx.menuItem.findUnique({
        where: { id: item.menuItemId },
        include: { station: true },
      });

      if (!menuItem || !menuItem.active) {
        throw new Error("Menu item not available");
      }

      const portion = await tx.menuPortion.findFirst({
        where: {
          id: item.portionId,
          menuItemId: item.menuItemId,
        },
      });

      if (!portion) {
        throw new Error("Invalid menu portion");
      }

      const price = await tx.menuItemPrice.findUnique({
        where: {
          menuItemId_outletId_portionId_seatingArea: {
            menuItemId: item.menuItemId,
            outletId: data.outletId,
            portionId: item.portionId,
            seatingArea: item.seatingArea,
          },
        },
      });

      if (!price) {
        throw new Error("Price not configured for this item");
      }

      const lineTotal = new Prisma.Decimal(price.price).mul(
        item.quantity
      );

      total = total.add(lineTotal);

      preparedItems.push({
        menuItemId: menuItem.id,
        portionId: portion.id,
        quantity: item.quantity,
        unitPrice: price.price,
        note: item.note,
        stationId: menuItem.stationId,
      });
    }

    const orderNumber = `TT-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}`;

    const order = await tx.order.create({
      data: {
        orderNumber,
        outletId: data.outletId,
        totalAmount: total,
        items: {
          create: preparedItems.map((item) => ({
            menuItemId: item.menuItemId,
            portionId: item.portionId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            note: item.note,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    for (let i = 0; i < order.items.length; i++) {
      const orderItem = order.items[i];
      const prepared = preparedItems[i];

      await tx.kitchenTicket.create({
        data: {
          orderId: order.id,
          orderItemId: orderItem.id,
          outletId: data.outletId,
          stationId: prepared.stationId,
        },
      });
    }

    return order;
  });

  // Publish only after the transaction successfully commits.
  try {
    const tickets = await prisma.kitchenTicket.findMany({
      where: { orderId: created.id },
      include: {
        order: true,
        orderItem: {
          include: {
            menuItem: true,
            portion: true,
          },
        },
        station: true,
      },
    });

    for (const ticket of tickets) {
      publishKitchenTicket({
        id: ticket.id,
        outletId: ticket.outletId,
        stationId: ticket.stationId,
        orderId: ticket.orderId,
        status: ticket.status,
        createdAt: ticket.createdAt,
      });
    }
  } catch (error) {
    // The order is already saved. Recovery API will
    // retrieve tickets even if live publishing fails.
    console.error("Socket publishing failed:", error);
  }

  return created;
}
