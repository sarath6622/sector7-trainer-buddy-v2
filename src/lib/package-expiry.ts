/**
 * When does a PT package expire? (ADR-058)
 *
 * `PtPackage.endDate` is a calendar day, INCLUSIVE: a package ending 31 Dec is
 * usable all of 31 Dec and expired from 00:00 on 1 Jan, gym time. It is stored
 * as midnight UTC (05:30 IST), so comparing it with the current time expires the
 * package on the morning of its last day. Always compare through these helpers.
 *
 * Gym time is fixed to IST (no DST) because the server runs in UTC on Vercel.
 */
const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;

/** Whole days since the epoch, on the gym's calendar. */
function gymDay(date: Date): number {
  return Math.floor((date.getTime() + IST_OFFSET_MS) / DAY_MS);
}

/**
 * Start of the gym's current day. A package is expired when
 * `endDate < packageExpiryCutoff()`; use this in Prisma `lt` filters.
 */
export function packageExpiryCutoff(now: Date = new Date()): Date {
  return new Date(gymDay(now) * DAY_MS - IST_OFFSET_MS);
}

export function isPackageExpired(
  endDate: Date | null | undefined,
  now: Date = new Date(),
): boolean {
  return endDate != null && endDate < packageExpiryCutoff(now);
}

/** Calendar days until the end date: 0 on the last day, negative once expired. */
export function daysUntilPackageEnd(endDate: Date, now: Date = new Date()): number {
  return gymDay(endDate) - gymDay(now);
}
