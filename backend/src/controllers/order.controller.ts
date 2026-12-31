
import type { Request, Response } from "express";
import { createOrder } from "../services/order.service";

export async function createOrderController(
  req: Request,
  res: Response
) {
  try {
    const order = await createOrder(req.body);

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    console.error("Order creation error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to create order",
    });
  }
}
