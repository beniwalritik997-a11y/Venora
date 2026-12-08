import { prisma } from "./prisma";

export async function createNotification(params: {
  userId: string;
  type: "BOOKING" | "MESSAGE" | "VERIFICATION" | "PAYMENT" | "SYSTEM";
  title: string;
  body: string;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      link: params.link,
    },
  });
}

export async function logAudit(params: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  return prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      actorEmail: params.actorEmail ?? null,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    },
  });
}

export async function trackEvent(params: {
  eventType: "PAGE_VIEW" | "SEARCH" | "ENQUIRY" | "BOOKING_REQUEST" | "BOOKING_COMPLETED";
  userId?: string | null;
  listingId?: string | null;
  meta?: Record<string, unknown>;
}) {
  return prisma.analyticsEvent.create({
    data: {
      eventType: params.eventType,
      userId: params.userId ?? null,
      listingId: params.listingId ?? null,
      metaJson: params.meta ? JSON.stringify(params.meta) : null,
    },
  });
}
