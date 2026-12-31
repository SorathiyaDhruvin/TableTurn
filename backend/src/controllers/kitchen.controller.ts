
import type { Request, Response } from "express";
import {
  recoverKitchenTickets,
} from "../services/kitchen.service";

export async function recoverTickets(
  req: Request,
  res: Response
) {
  try {
    const { stationId, since } = req.query;

    // Temporary development identification.
    // Replace with authenticated user context in production.
    const outletId = req.header("x-outlet-id");

    if (!outletId || typeof stationId !== "string") {
      res.status(400).json({
        success: false,
        message: "Outlet ID and station ID are required",
      });
      return;
    }

    let sinceDate: Date | undefined;

    if (since !== undefined) {
      if (typeof since !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid synchronization timestamp",
        });
        return;
      }

      sinceDate = new Date(since);

      if (Number.isNaN(sinceDate.getTime())) {
        res.status(400).json({
          success: false,
          message: "Invalid synchronization timestamp",
        });
        return;
      }
    }

    const tickets = await recoverKitchenTickets(
      outletId,
      stationId,
      sinceDate
    );

    res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
      syncTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Recovery error:", error);

    res.status(500).json({
      success: false,
      message: "Ticket recovery failed",
    });
  }
}
