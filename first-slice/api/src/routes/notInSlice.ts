import { Router } from "express";
import { authenticate } from "../auth.js";
import { HttpError } from "../errors.js";

// Fixed addresses (BRD Annexure A.3) that are not part of the first slice.
// They answer 501 so nobody mistakes them for a missing route.
export const notInSliceRouter = Router();

const notYet = () => {
  throw new HttpError(501, "NOT_IN_FIRST_SLICE", "This address is built after the client approves the first slice.");
};

notInSliceRouter.post("/orders/:id/status", authenticate, notYet);
notInSliceRouter.post("/imports/menu", authenticate, notYet);
notInSliceRouter.get("/reports/day", authenticate, notYet);
