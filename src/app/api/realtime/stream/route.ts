import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let interval: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      const pushSnapshot = async () => {
        try {
          const [unreadNotifications, unreadMessages] = await Promise.all([
            prisma.notification.count({ where: { userId: user.id, isRead: false } }),
            prisma.message.count({
              where: {
                isRead: false,
                senderId: { not: user.id },
                enquiry: {
                  OR: [
                    { businessUserId: user.id },
                    { listing: { ownerId: user.id } },
                  ],
                },
              },
            }),
          ]);
          const payload = JSON.stringify({ unreadNotifications, unreadMessages, ts: Date.now() });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        } catch {
          // ignore transient stream close
        }
      };

      await pushSnapshot();
      interval = setInterval(pushSnapshot, 4000);
    },
    cancel() {
      if (interval) clearInterval(interval);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
