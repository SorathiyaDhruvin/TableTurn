import { Request, Response } from "express";
import {
  getOutletMenu,
  getMenuItemById
} from "../services/menu.service";

export async function getMenu(req: Request, res: Response) {
  try {
    const outletId = req.params.outletId;

    if (typeof outletId !== "string" || !outletId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid Outlet ID is required"
      });
    }

    const menu = await getOutletMenu(outletId);

    return res.status(200).json({
      success: true,
      count: menu.length,
      data: menu
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to load menu"
    });
  }
}

export async function getMenuItem(req: Request, res: Response) {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid Menu Item ID is required"
      });
    }

    const item = await getMenuItemById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve menu item"
    });
  }
}
