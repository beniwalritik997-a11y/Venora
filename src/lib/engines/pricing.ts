export type DurationType = "HOURLY" | "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";
export type CancellationPolicy = "FLEXIBLE" | "MODERATE" | "STRICT";

export interface PricingRuleInput {
  durationType: string;
  discountPercent: number;
  minUnits: number;
}

export interface PriceCalculatorInput {
  hourlyPrice?: number | null;
  dailyPrice?: number | null;
  weeklyPrice?: number | null;
  monthlyPrice: number;
  securityDeposit?: number;
  durationType: DurationType;
  durationUnits: number;
  serviceFeePercent?: number;
  gstPercent?: number;
  includeDeposit?: boolean;
  pricingRules?: PricingRuleInput[];
}

export interface PriceBreakdown {
  unitRate: number;
  durationUnits: number;
  durationType: DurationType;
  subtotal: number;
  discountAmount: number;
  discountedBase: number;
  serviceFeePercent: number;
  serviceFee: number;
  gstPercent: number;
  gstAmount: number;
  depositAmount: number;
  totalAmount: number;
  ownerPayoutEstimate: number;
}

/**
 * Computes unit rate from listing base prices, deriving missing intervals deterministically.
 */
export function resolveUnitRate(
  prices: Pick<PriceCalculatorInput, "hourlyPrice" | "dailyPrice" | "weeklyPrice" | "monthlyPrice">,
  durationType: DurationType
): number {
  const monthly = Math.max(0, Math.round(prices.monthlyPrice));
  const daily = prices.dailyPrice && prices.dailyPrice > 0
    ? Math.round(prices.dailyPrice)
    : Math.max(500, Math.round(monthly / 22));
  const weekly = prices.weeklyPrice && prices.weeklyPrice > 0
    ? Math.round(prices.weeklyPrice)
    : Math.round(daily * 5.5);
  const hourly = prices.hourlyPrice && prices.hourlyPrice > 0
    ? Math.round(prices.hourlyPrice)
    : Math.max(150, Math.round(daily / 8));

  switch (durationType) {
    case "HOURLY":
      return hourly;
    case "DAILY":
    case "CUSTOM":
      return daily;
    case "WEEKLY":
      return weekly;
    case "MONTHLY":
      return monthly;
    default:
      return daily;
  }
}

/**
 * Calculates full booking price breakdown including discounts, platform fee, GST, and deposit.
 */
export function calculateBookingPrice(input: PriceCalculatorInput): PriceBreakdown {
  const units = Math.max(1, Math.floor(input.durationUnits));
  const unitRate = resolveUnitRate(input, input.durationType);
  const subtotal = unitRate * units;

  // Determine best applicable discount from listing rules or default tier discounts
  let bestDiscountPct = 0;
  if (input.pricingRules && input.pricingRules.length > 0) {
    for (const rule of input.pricingRules) {
      if (
        (rule.durationType === input.durationType ||
          (input.durationType === "MONTHLY" && rule.durationType === "QUARTERLY")) &&
        units >= rule.minUnits
      ) {
        bestDiscountPct = Math.max(bestDiscountPct, rule.discountPercent);
      }
    }
  } else {
    if (input.durationType === "MONTHLY" && units >= 3) bestDiscountPct = 8;
    else if (input.durationType === "MONTHLY" && units >= 6) bestDiscountPct = 12;
    else if (input.durationType === "DAILY" && units >= 10) bestDiscountPct = 5;
  }

  const discountAmount = Math.round((subtotal * bestDiscountPct) / 100);
  const discountedBase = Math.max(0, subtotal - discountAmount);

  const serviceFeePercent = input.serviceFeePercent ?? 6;
  const serviceFee = Math.round((discountedBase * serviceFeePercent) / 100);

  const gstPercent = input.gstPercent ?? 18;
  // GST applies on booking value + platform service fee (standard Indian commercial space tax)
  const gstAmount = Math.round(((discountedBase + serviceFee) * gstPercent) / 100);

  // Refundable deposit only applies to monthly or weekly extended stays when configured
  const depositAmount =
    input.includeDeposit !== false && (input.durationType === "MONTHLY" || input.durationType === "WEEKLY")
      ? Math.max(0, Math.round(input.securityDeposit ?? 0))
      : 0;

  const totalAmount = discountedBase + serviceFee + gstAmount + depositAmount;
  const ownerPayoutEstimate = Math.max(0, discountedBase - Math.round((discountedBase * 4) / 100));

  return {
    unitRate,
    durationUnits: units,
    durationType: input.durationType,
    subtotal,
    discountAmount,
    discountedBase,
    serviceFeePercent,
    serviceFee,
    gstPercent,
    gstAmount,
    depositAmount,
    totalAmount,
    ownerPayoutEstimate,
  };
}

/**
 * Computes refund amount based on Venora cancellation policies and hours remaining before startDate.
 */
export function calculateCancellationRefund(params: {
  policy: CancellationPolicy | string;
  paidAmount: number;
  depositAmount: number;
  startDate: Date;
  cancelledAt?: Date;
}): { refundAmount: number; refundPercent: number; explanation: string } {
  const now = params.cancelledAt ?? new Date();
  const hoursUntilStart = (params.startDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  const refundableBase = Math.max(0, params.paidAmount - params.depositAmount);

  let rentalRefundPct = 0;
  let explanation = "";

  if (params.policy === "FLEXIBLE") {
    if (hoursUntilStart >= 24) {
      rentalRefundPct = 100;
      explanation = "100% rental + deposit refund (cancelled >= 24h before start).";
    } else if (hoursUntilStart > 0) {
      rentalRefundPct = 50;
      explanation = "50% rental + 100% deposit refund (cancelled within 24h).";
    } else {
      rentalRefundPct = 0;
      explanation = "Deposit refunded; rental non-refundable after start time.";
    }
  } else if (params.policy === "MODERATE") {
    if (hoursUntilStart >= 72) {
      rentalRefundPct = 100;
      explanation = "100% rental + deposit refund (cancelled >= 72h before start).";
    } else if (hoursUntilStart >= 24) {
      rentalRefundPct = 50;
      explanation = "50% rental + 100% deposit refund (cancelled 24h-72h before start).";
    } else {
      rentalRefundPct = 0;
      explanation = "Deposit refunded; rental non-refundable within 24h of start.";
    }
  } else {
    // STRICT
    if (hoursUntilStart >= 168) {
      rentalRefundPct = 50;
      explanation = "50% rental + 100% deposit refund (Strict policy >= 7 days notice).";
    } else {
      rentalRefundPct = 0;
      explanation = "Deposit refunded; rental non-refundable within 7 days under Strict policy.";
    }
  }

  const refundAmount = Math.round((refundableBase * rentalRefundPct) / 100) + params.depositAmount;
  return {
    refundAmount: Math.min(params.paidAmount, refundAmount),
    refundPercent: rentalRefundPct,
    explanation,
  };
}
