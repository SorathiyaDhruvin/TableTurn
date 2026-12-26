// The business day starts at 06:00 India time (BRD section 11, rule 5).
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_START_MS = 6 * 60 * 60 * 1000;

export function businessDateFor(instant: Date): string {
  const shifted = new Date(instant.getTime() + IST_OFFSET_MS - DAY_START_MS);
  return shifted.toISOString().slice(0, 10);
}
