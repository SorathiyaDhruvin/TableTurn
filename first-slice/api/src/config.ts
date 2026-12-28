function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.`);
  return value;
}

export const config = {
  get jwtSecret(): string {
    return required("JWT_SECRET");
  },
  get jwtExpiresIn(): string {
    return process.env.JWT_EXPIRES_IN ?? "12h";
  },
  get bcryptRounds(): number {
    return Number(process.env.BCRYPT_ROUNDS ?? 12);
  },
  get corsOrigin(): string {
    return process.env.CORS_ORIGIN ?? "http://localhost:5173";
  },
  get port(): number {
    return Number(process.env.PORT ?? 4000);
  },
  // Guest ordering is outside Release 1.0, so it stays off unless someone turns it on.
  get qrOrders(): boolean {
    return process.env.ENABLE_QR_ORDERS === "true";
  },
  version: "0.1.0-first-slice",
};
