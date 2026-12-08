import type { DurationType } from "./pricing";

export interface TimeRange {
  startDate: Date;
  endDate: Date;
  reason?: string;
}

export interface AvailabilityResult {
  available: boolean;
  conflicts: TimeRange[];
  message: string;
}

const ACTIVE_CONFLICT_BOOKING_STATUSES = new Set([
  "APPROVED",
  "PAID",
  "CONFIRMED",
]);

export function isActiveBookingStatus(status: string): boolean {
  return ACTIVE_CONFLICT_BOOKING_STATUSES.has(status);
}

/**
 * Checks whether two intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 * Exact touch at boundary (aEnd === bStart) is NOT an overlap so back-to-back slots work.
 */
export function rangesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/**
 * Computes endDate deterministically from startDate, durationType, and durationUnits.
 */
export function computeEndDate(
  startDate: Date,
  durationType: DurationType,
  durationUnits: number
): Date {
  const units = Math.max(1, Math.floor(durationUnits));
  const end = new Date(startDate.getTime());

  switch (durationType) {
    case "HOURLY":
      end.setHours(end.getHours() + units);
      break;
    case "DAILY":
    case "CUSTOM":
      end.setDate(end.getDate() + units);
      break;
    case "WEEKLY":
      end.setDate(end.getDate() + units * 7);
      break;
    case "MONTHLY":
      end.setMonth(end.getMonth() + units);
      break;
  }

  return end;
}

/**
 * Computes duration units between two dates for a given durationType.
 */
export function computeDurationUnits(
  startDate: Date,
  endDate: Date,
  durationType: DurationType
): number {
  const diffMs = Math.max(0, endDate.getTime() - startDate.getTime());
  const hourMs = 1000 * 60 * 60;
  const dayMs = hourMs * 24;

  switch (durationType) {
    case "HOURLY":
      return Math.max(1, Math.ceil(diffMs / hourMs));
    case "DAILY":
    case "CUSTOM":
      return Math.max(1, Math.ceil(diffMs / dayMs));
    case "WEEKLY":
      return Math.max(1, Math.ceil(diffMs / (dayMs * 7)));
    case "MONTHLY":
      return Math.max(1, Math.ceil(diffMs / (dayMs * 30)));
    default:
      return 1;
  }
}

/**
 * Evaluates availability against owner blocks and active bookings, preventing double booking.
 */
export function checkAvailability(params: {
  startDate: Date;
  endDate: Date;
  blocks: TimeRange[];
  bookings: Array<{ startDate: Date; endDate: Date; status: string; id?: string }>;
  excludeBookingId?: string;
}): AvailabilityResult {
  if (params.endDate.getTime() <= params.startDate.getTime()) {
    return {
      available: false,
      conflicts: [],
      message: "End date/time must be strictly after start date/time.",
    };
  }

  const conflicts: TimeRange[] = [];

  for (const block of params.blocks) {
    if (rangesOverlap(params.startDate, params.endDate, block.startDate, block.endDate)) {
      conflicts.push({
        startDate: block.startDate,
        endDate: block.endDate,
        reason: block.reason ?? "BLOCKED",
      });
    }
  }

  for (const booking of params.bookings) {
    if (params.excludeBookingId && booking.id === params.excludeBookingId) continue;
    if (!isActiveBookingStatus(booking.status)) continue;

    if (rangesOverlap(params.startDate, params.endDate, booking.startDate, booking.endDate)) {
      conflicts.push({
        startDate: booking.startDate,
        endDate: booking.endDate,
        reason: `BOOKING_${booking.status}`,
      });
    }
  }

  if (conflicts.length > 0) {
    return {
      available: false,
      conflicts,
      message: `Selected window conflicts with ${conflicts.length} unavailable slot(s).`,
    };
  }

  return {
    available: true,
    conflicts: [],
    message: "Selected dates are available.",
  };
}
