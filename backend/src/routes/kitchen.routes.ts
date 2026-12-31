import { Router } from "express";
import { recoverTickets } from "../controllers/kitchen.controller";

const router = Router();

router.get("/tickets/recover", recoverTickets);

export default router;
