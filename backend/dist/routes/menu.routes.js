"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const menu_controller_1 = require("../controllers/menu.controller");
const router = (0, express_1.Router)();
router.get("/outlets/:outletId/menu", menu_controller_1.getMenu);
router.get("/menu/:id", menu_controller_1.getMenuItem);
exports.default = router;
//# sourceMappingURL=menu.routes.js.map