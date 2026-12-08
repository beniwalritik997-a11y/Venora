import { describe, it, expect } from "vitest";
import {
  calculateBookingPrice,
  calculateCancellationRefund,
  resolveUnitRate,
} from "@/lib/engines/pricing";

describe("VENORA Price Calculator Engine", () => {
  it("resolves hourly, daily, weekly, and monthly rates cleanly", () => {
    const base = { hourlyPrice: 700, dailyPrice: 4000, weeklyPrice: 22000, monthlyPrice: 74000 };
    expect(resolveUnitRate(base, "HOURLY")).toBe(700);
    expect(resolveUnitRate(base, "DAILY")).toBe(4000);
    expect(resolveUnitRate(base, "WEEKLY")).toBe(22000);
    expect(resolveUnitRate(base, "MONTHLY")).toBe(74000);
  });

  it("derives daily and hourly fallback rates when only monthlyPrice is set", () => {
    const derivedDaily = resolveUnitRate({ monthlyPrice: 44000 }, "DAILY");
    expect(derivedDaily).toBe(2000);
    const derivedHourly = resolveUnitRate({ monthlyPrice: 44000 }, "HOURLY");
    expect(derivedHourly).toBe(250);
  });

  it("applies service fee (6%), GST (18%), and duration discount accurately", () => {
    const breakdown = calculateBookingPrice({
      dailyPrice: 4000,
      monthlyPrice: 74000,
      durationType: "DAILY",
      durationUnits: 10,
      serviceFeePercent: 6,
      gstPercent: 18,
      includeDeposit: false,
    });

    // 4000 * 10 = 40000; default 10+ days discount = 5% => 2000 discount; discountedBase = 38000
    expect(breakdown.subtotal).toBe(40000);
    expect(breakdown.discountAmount).toBe(2000);
    expect(breakdown.discountedBase).toBe(38000);
    expect(breakdown.serviceFee).toBe(2280);
    // GST = 18% of (38000 + 2280) = 7250.4 -> 7250
    expect(breakdown.gstAmount).toBe(7250);
    expect(breakdown.totalAmount).toBe(38000 + 2280 + 7250);
  });

  it("includes refundable deposit only on monthly/weekly stays when enabled", () => {
    const monthly = calculateBookingPrice({
      monthlyPrice: 50000,
      securityDeposit: 25000,
      durationType: "MONTHLY",
      durationUnits: 1,
      includeDeposit: true,
    });
    expect(monthly.depositAmount).toBe(25000);

    const daily = calculateBookingPrice({
      dailyPrice: 3000,
      monthlyPrice: 50000,
      securityDeposit: 25000,
      durationType: "DAILY",
      durationUnits: 2,
      includeDeposit: true,
    });
    expect(daily.depositAmount).toBe(0);
  });

  it("computes cancellation refunds per FLEXIBLE, MODERATE, and STRICT policies", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    const in48Hours = new Date("2026-12-12T10:00:00Z");
    const in10Hours = new Date("2026-12-10T20:00:00Z");

    const flex48 = calculateCancellationRefund({
      policy: "FLEXIBLE",
      paidAmount: 20000,
      depositAmount: 5000,
      startDate: in48Hours,
      cancelledAt: now,
    });
    expect(flex48.refundAmount).toBe(20000);

    const flex10 = calculateCancellationRefund({
      policy: "FLEXIBLE",
      paidAmount: 20000,
      depositAmount: 5000,
      startDate: in10Hours,
      cancelledAt: now,
    });
    // 50% of 15000 + 5000 deposit = 12500
    expect(flex10.refundAmount).toBe(12500);

    const strict48 = calculateCancellationRefund({
      policy: "STRICT",
      paidAmount: 20000,
      depositAmount: 5000,
      startDate: in48Hours,
      cancelledAt: now,
    });
    expect(strict48.refundAmount).toBe(5000);
  });
});
