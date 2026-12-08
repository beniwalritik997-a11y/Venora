export type BookingStatus =
  | "PENDING"
  | "APPROVED"
  | "COUNTERED"
  | "PAID"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED";

export type UserRole = "BUSINESS" | "OWNER" | "ADMIN";

const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["APPROVED", "COUNTERED", "REJECTED", "CANCELLED"],
  COUNTERED: ["APPROVED", "PAID", "REJECTED", "CANCELLED"],
  APPROVED: ["PAID", "CANCELLED", "REJECTED"],
  PAID: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
};

export function canTransitionBooking(
  from: BookingStatus,
  to: BookingStatus,
  role: UserRole
): { allowed: boolean; reason?: string } {
  if (!TRANSITIONS[from]?.includes(to)) {
    return {
      allowed: false,
      reason: `Cannot transition booking from ${from} to ${to}.`,
    };
  }

  if ((to === "APPROVED" || to === "COUNTERED" || to === "REJECTED") && role === "BUSINESS") {
    // Business can accept a counter offer by paying or cancelling, not self-approve
    return { allowed: false, reason: "Only the property owner or admin can perform this action." };
  }

  if (to === "PAID" && role === "OWNER") {
    return { allowed: false, reason: "Only the business seeker or payment webhook can mark a booking paid." };
  }

  if (to === "COMPLETED" && role === "BUSINESS") {
    return { allowed: false, reason: "Only owner or admin can mark a stay completed." };
  }

  return { allowed: true };
}
