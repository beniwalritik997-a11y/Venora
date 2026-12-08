import { describe, it, expect } from "vitest";
import {
  checkAvailability,
  computeEndDate,
  rangesOverlap,
} from "@/lib/engines/availability";

describe("VENORA Availability Engine", () => {
  it("detects overlapping intervals while allowing exact boundary touch", () => {
    const aStart = new Date("2026-12-15T09:00:00Z");
    const aEnd = new Date("2026-12-18T09:00:00Z");
    const bTouchStart = new Date("2026-12-18T09:00:00Z");
    const bTouchEnd = new Date("2026-12-20T09:00:00Z");
    const bOverlapStart = new Date("2026-12-17T09:00:00Z");

    expect(rangesOverlap(aStart, aEnd, bTouchStart, bTouchEnd)).toBe(false);
    expect(rangesOverlap(aStart, aEnd, bOverlapStart, bTouchEnd)).toBe(true);
  });

  it("prevents double booking against confirmed/paid/approved bookings and owner blocks", () => {
    const result = checkAvailability({
      startDate: new Date("2026-12-20T09:00:00Z"),
      endDate: new Date("2026-12-23T09:00:00Z"),
      blocks: [
        {
          startDate: new Date("2026-12-25T00:00:00Z"),
          endDate: new Date("2026-12-27T00:00:00Z"),
          reason: "MAINTENANCE",
        },
      ],
      bookings: [
        {
          id: "bk1",
          startDate: new Date("2026-12-21T09:00:00Z"),
          endDate: new Date("2026-12-22T09:00:00Z"),
          status: "CONFIRMED",
        },
      ],
    });

    expect(result.available).toBe(false);
    expect(result.conflicts).toHaveLength(1);
  });

  it("ignores CANCELLED or REJECTED bookings as non-blocking", () => {
    const result = checkAvailability({
      startDate: new Date("2026-12-20T09:00:00Z"),
      endDate: new Date("2026-12-23T09:00:00Z"),
      blocks: [],
      bookings: [
        {
          id: "bk-cancelled",
          startDate: new Date("2026-12-20T09:00:00Z"),
          endDate: new Date("2026-12-22T09:00:00Z"),
          status: "CANCELLED",
        },
      ],
    });
    expect(result.available).toBe(true);
  });

  it("computes endDate accurately for hourly, daily, weekly, and monthly units", () => {
    const start = new Date("2026-12-01T10:00:00Z");
    expect(computeEndDate(start, "HOURLY", 4).toISOString()).toBe("2026-12-01T14:00:00.000Z");
    expect(computeEndDate(start, "DAILY", 3).toISOString()).toBe("2026-12-04T10:00:00.000Z");
    expect(computeEndDate(start, "WEEKLY", 2).toISOString()).toBe("2026-12-15T10:00:00.000Z");
    expect(computeEndDate(start, "MONTHLY", 1).toISOString()).toBe("2027-01-01T10:00:00.000Z");
  });
});
