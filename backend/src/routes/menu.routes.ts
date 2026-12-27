import { Router } from "express";
import {
  getMenu,
  getMenuItem
} from "../controllers/menu.controller";

const router = Router();

router.get("/outlets/:outletId/menu", getMenu);

router.get("/menu/:id", getMenuItem);

export default router;
