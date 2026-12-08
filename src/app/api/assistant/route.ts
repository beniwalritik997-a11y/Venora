import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { NCR_CITIES, SPACE_TYPE_LABELS } from "@/lib/constants";

const schema = z.object({
  message: z.string().min(1).max(600),
});

interface ExtractedFilters {
  city?: string;
  spaceType?: string;
  minCapacity?: number;
  maxPrice?: number;
  duration?: string;
  verifiedOnly?: boolean;
}

function parseQueryRuleBased(text: string): { filters: ExtractedFilters; reply: string } {
  const lower = text.toLowerCase();
  const filters: ExtractedFilters = {};

  // City extraction
  for (const city of NCR_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      filters.city = city;
      break;
    }
  }
  if (!filters.city && (lower.includes("gurgaon") || lower.includes("cyber"))) {
    filters.city = "Gurugram";
  }

  // Space type extraction
  if (lower.includes("office") || lower.includes("cabin") || lower.includes("suite")) filters.spaceType = "OFFICE";
  else if (lower.includes("cowork") || lower.includes("desk")) filters.spaceType = "COWORKING";
  else if (lower.includes("kiosk")) filters.spaceType = "KIOSK";
  else if (lower.includes("shop") || lower.includes("retail") || lower.includes("store")) filters.spaceType = "SHOP";
  else if (lower.includes("warehouse") || lower.includes("storage") || lower.includes("godown")) filters.spaceType = "WAREHOUSE";
  else if (lower.includes("studio") || lower.includes("podcast") || lower.includes("shoot")) filters.spaceType = "STUDIO";
  else if (lower.includes("event") || lower.includes("pop-up") || lower.includes("popup")) filters.spaceType = "EVENT_POPUP";
  else if (lower.includes("meeting") || lower.includes("boardroom") || lower.includes("conference")) filters.spaceType = "MEETING_ROOM";

  // Capacity extraction (e.g. "10-seat", "15 people", "20 team")
  const capMatch = lower.match(/(\d+)\s*[-\s]?(seat|seater|people|person|desk|team|pax|guests?)/);
  if (capMatch) {
    filters.minCapacity = Number(capMatch[1]);
  }

  // Duration extraction
  if (lower.includes("hour")) filters.duration = "HOURLY";
  else if (lower.includes("day") || lower.includes("weekend")) filters.duration = "DAILY";
  else if (lower.includes("week")) filters.duration = "WEEKLY";
  else if (lower.includes("month")) filters.duration = "MONTHLY";

  // Budget extraction (e.g. "80k", "1.2l", "under 50000")
  const budgetMatch = lower.match(/(?:under|below|max|budget|<|upto)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k|l|lakh)?/);
  if (budgetMatch) {
    let val = Number(budgetMatch[1]);
    if (budgetMatch[2] === "k") val *= 1000;
    else if (budgetMatch[2] === "l" || budgetMatch[2] === "lakh") val *= 100000;
    // Ignore tiny numbers like "3 months" or "10-seat"
    if (val >= 500) {
      filters.maxPrice = Math.round(val);
    }
  }

  if (lower.includes("verified")) filters.verifiedOnly = true;

  // FAQ quick answers
  if (lower.includes("verify") || lower.includes("verification") || lower.includes("trust")) {
    return {
      filters,
      reply:
        "Every Venora Verified space passes a 5-point inspection: ownership/sublet proof, host KYC, fire & power safety check, accurate live photos, and transparent pricing.",
    };
  }
  if (lower.includes("cancel") || lower.includes("refund")) {
    return {
      filters,
      reply:
        "Refunds follow each listing's Flexible, Moderate, or Strict policy. Deposits are always refunded in full; rental refunds adjust by hours of notice before start.",
    };
  }
  if (lower.includes("fee") || lower.includes("pricing") || lower.includes("broker") || lower.includes("gst")) {
    return {
      filters,
      reply:
        "Venora charges zero brokerage. Bookings show base rental, pilot duration discounts, a transparent 6% platform service fee, and 18% GST upfront.",
    };
  }

  const parts: string[] = [];
  if (filters.minCapacity) parts.push(`${filters.minCapacity}+ seat`);
  if (filters.spaceType) parts.push(SPACE_TYPE_LABELS[filters.spaceType] || filters.spaceType);
  if (filters.city) parts.push(`in ${filters.city}`);
  if (filters.maxPrice) parts.push(`under ₹${filters.maxPrice.toLocaleString("en-IN")}`);

  return {
    filters,
    reply:
      parts.length > 0
        ? `I parsed your request for a ${parts.join(" ")}. Here are the closest matching spaces in Delhi NCR:`
        : "Tell me your city (Delhi, Gurugram, Noida, Faridabad, Ghaziabad, Sonipat), space type, team size, or budget — or ask about verification, pricing, and cancellations.",
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message required." }, { status: 400 });
    }

    const userText = parsed.data.message.trim();
    const fallback = parseQueryRuleBased(userText);
    let reply = fallback.reply;
    let filters = fallback.filters;
    let engine: "gemini" | "rule-based" = "rule-based";

    if (process.env.GEMINI_API_KEY) {
      try {
        const prompt = `You are Venora's commercial real-estate assistant in Delhi NCR. Extract JSON { "reply": string, "filters": { "city"?: "Delhi"|"Gurugram"|"Noida"|"Faridabad"|"Ghaziabad"|"Sonipat", "spaceType"?: "OFFICE"|"COWORKING"|"SHOP"|"KIOSK"|"WAREHOUSE"|"STUDIO"|"EVENT_POPUP"|"MEETING_ROOM", "minCapacity"?: number, "maxPrice"?: number, "duration"?: "HOURLY"|"DAILY"|"WEEKLY"|"MONTHLY" } } from user query: "${userText}". Respond ONLY with valid JSON.`;
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          }
        );
        if (gRes.ok) {
          const gData = await gRes.json();
          const rawText = gData.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const cleaned = rawText.replace(/```json|```/g, "").trim();
          const obj = JSON.parse(cleaned);
          if (obj.reply) reply = obj.reply;
          if (obj.filters) filters = { ...filters, ...obj.filters };
          engine = "gemini";
        }
      } catch {
        // Use rule-based fallback seamlessly
      }
    }

    // Query matching listings
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { status: "ACTIVE" };
    if (filters.city) where.city = filters.city;
    if (filters.spaceType) where.spaceType = filters.spaceType;
    if (filters.minCapacity) where.capacity = { gte: filters.minCapacity };
    if (filters.verifiedOnly) where.isVerified = true;

    const candidates = await prisma.listing.findMany({
      where,
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      take: 12,
    });

    const matches = candidates
      .filter((l) => {
        if (!filters.maxPrice) return true;
        const rate =
          filters.duration === "HOURLY"
            ? l.hourlyPrice || 800
            : filters.duration === "DAILY"
            ? l.dailyPrice || 3000
            : l.monthlyPrice;
        return rate <= filters.maxPrice;
      })
      .slice(0, 4)
      .map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        city: l.city,
        area: l.area,
        spaceType: l.spaceType,
        monthlyPrice: l.monthlyPrice,
        dailyPrice: l.dailyPrice,
        capacity: l.capacity,
        image: l.images[0]?.url || "/images/spaces/office.svg",
      }));

    const searchUrlParams = new URLSearchParams();
    if (filters.city) searchUrlParams.set("city", filters.city);
    if (filters.spaceType) searchUrlParams.set("spaceType", filters.spaceType);
    if (filters.minCapacity) searchUrlParams.set("minCapacity", String(filters.minCapacity));
    if (filters.maxPrice) searchUrlParams.set("maxPrice", String(filters.maxPrice));
    if (filters.duration) searchUrlParams.set("duration", filters.duration);

    return NextResponse.json({
      reply,
      filters,
      searchUrl: `/explore?${searchUrlParams.toString()}`,
      matches,
      engine,
    });
  } catch (err) {
    console.error("Assistant error:", err);
    return NextResponse.json({ error: "Assistant unavailable." }, { status: 500 });
  }
}
