import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { connectMongo } from '@/lib/mongo';
import { Conversation } from '@/lib/schemas/conversation';
import { Message } from '@/lib/schemas/message';
import type { TenantSummary } from '@/lib/tenant-summary';

export async function GET(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'TENANT') {
      return NextResponse.json({ message: 'This is for tenant accounts' }, { status: 403 });
    }

    const [me, savedProperties, upcomingInspections, unreadNotifications] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.userId }, select: { createdAt: true, phone: true } }),
      prisma.favorite.count({
        where: { userId: user.userId, property: { status: { in: ['VERIFIED', 'RENTED'] } } },
      }),
      prisma.booking.count({
        where: {
          tenantId: user.userId,
          status: { in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'] },
          scheduledAt: { gte: new Date() },
        },
      }),
      prisma.notification.count({ where: { userId: user.userId, isRead: false } }),
    ]);

    // Messages live in MongoDB. If it is unreachable the rest of the summary still works.
    let enquiries: number | null = null;
    let unreadMessages: number | null = null;
    try {
      await connectMongo();
      const convs = (await Conversation.find({ tenantId: user.userId } as never)
        .select('_id')
        .lean()) as unknown as { _id: unknown }[];
      enquiries = convs.length;
      unreadMessages = convs.length
        ? ((await Message.countDocuments({
            conversationId: { $in: convs.map((c) => c._id) },
            senderId: { $ne: user.userId },
            isRead: { $ne: true },
          } as never)) as number)
        : 0;
    } catch (mongoErr) {
      console.error('[GET /api/tenant/summary] messages unavailable', mongoErr);
    }

    const body: TenantSummary = {
      memberSince: me?.createdAt ? new Date(me.createdAt).toISOString() : null,
      phone: me?.phone ?? null,
      savedProperties,
      upcomingInspections,
      unreadNotifications,
      enquiries,
      unreadMessages,
    };
    return NextResponse.json(body);
  } catch (err) {
    console.error('[GET /api/tenant/summary]', err);
    return NextResponse.json({ message: 'Failed to load your dashboard summary.' }, { status: 500 });
  }
}