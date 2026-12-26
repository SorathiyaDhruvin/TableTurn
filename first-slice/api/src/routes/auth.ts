import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { signToken } from "../auth.js";
import { prisma } from "../db.js";
import { HttpError } from "../errors.js";

export const authRouter = Router();

// Accepts loginId (or username or email) and password (or pin), so captains
// can use a 4-digit PIN and other staff a password (assumption A-13).
const loginSchema = z
  .object({
    loginId: z.string().trim().min(1).optional(),
    username: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(1).optional(),
    pin: z.string().min(1).optional(),
  })
  .refine((b) => (b.loginId ?? b.username ?? b.email) && (b.password ?? b.pin), {
    message: "Send loginId and password (or pin).",
  });

const MAX_FAILURES = 5;
const LOCK_MS = 5 * 60 * 1000;
const failures = new Map<string, { count: number; lockedUntil: number }>();

// Used when the login does not exist, so the time taken does not give it away.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 4);

authRouter.post("/login", async (req, res) => {
  const body = loginSchema.parse(req.body);
  const loginId = (body.loginId ?? body.username ?? body.email ?? "").toLowerCase();
  const secret = body.password ?? body.pin ?? "";

  const state = failures.get(loginId);
  if (state && state.lockedUntil > Date.now()) {
    throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many wrong tries. Wait 5 minutes, or ask a shift manager.");
  }

  const user = await prisma.user.findUnique({ where: { loginId }, include: { station: true } });
  const ok = await bcrypt.compare(secret, user?.credentialHash ?? DUMMY_HASH);

  if (!user || !ok || !user.active) {
    const count = (state?.count ?? 0) + 1;
    failures.set(loginId, { count, lockedUntil: count >= MAX_FAILURES ? Date.now() + LOCK_MS : 0 });
    throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong login or PIN.");
  }

  failures.delete(loginId);
  res.json({
    token: signToken(user.id),
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      companyId: user.companyId,
      outletId: user.outletId,
      station: user.station?.code ?? null,
    },
  });
});

// Test helper: clears the in-memory lockout counters.
export function resetLoginFailures() {
  failures.clear();
}
