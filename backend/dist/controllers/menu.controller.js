"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMenu = getMenu;
exports.getMenuItem = getMenuItem;
const menu_service_1 = require("../services/menu.service");
async function getMenu(req, res) {
    try {
        const outletId = req.params.outletId;
        if (typeof outletId !== "string" || !outletId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid Outlet ID is required"
            });
        }
        const menu = await (0, menu_service_1.getOutletMenu)(outletId);
        return res.status(200).json({
            success: true,
            count: menu.length,
            data: menu
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Unable to load menu"
        });
    }
}
async function getMenuItem(req, res) {
    try {
        const id = req.params.id;
        if (typeof id !== "string" || !id.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid Menu Item ID is required"
            });
        }
        const item = await (0, menu_service_1.getMenuItemById)(id);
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
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve menu item"
        });
    }
}
//# sourceMappingURL=menu.controller.js.map