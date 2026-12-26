import type { NextFunction, Request, Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { HttpError, forbidden } from "./errors.js";
import type { Role, StationCode } from "./generated/prisma/enums.js";

export interface AuthUser {
  id: string;
  name: string;
  role: Role;
  companyId: string;
  outletId: string | null;
  stationId: string | null;
  stationCode: StationCode | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: string): string {
  return jwt.sign({}, config.jwtSecret, {
    subject: userId,
    expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

// The token only names the person. Company, dhaba, role and "still active" are
// read from the database on every request, so a member of staff who leaves can
// be switched off the same day (BRD R3).
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "UNAUTHENTICATED", "Sign in first.");

  let userId: string;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (typeof payload === "string" || !payload.sub) throw new Error("bad token");
    userId = payload.sub;
  } catch {
    throw new HttpError(401, "UNAUTHENTICATED", "Your sign-in has expired. Sign in again.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, include: { station: true } });
  if (!user || !user.active) throw new HttpError(401, "UNAUTHENTICATED", "This account is switched off.");

  req.user = {
    id: user.id,
    name: user.name,
    role: user.role,
    companyId: user.companyId,
    outletId: user.outletId,
    stationId: user.stationId,
    stationCode: user.station?.code ?? null,
  };
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) throw forbidden();
    next();
  };
}

// Printed inside each table's QR code. The table id cannot be changed without breaking the signature.
export function tableToken(tableId: string): string {
  const signature = createHmac("sha256", config.jwtSecret).update(`table:${tableId}`).digest("base64url");
  return `${tableId}.${signature}`;
}

export function tableIdFromToken(token: string): string {
  const tableId = token.split(".")[0]!;
  const expected = Buffer.from(tableToken(tableId));
  const given = Buffer.from(token);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new HttpError(401, "BAD_TABLE_QR", "This table QR code is not valid.");
  }
  return tableId;
}
