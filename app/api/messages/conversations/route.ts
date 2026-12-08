import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectMongo } from '@/lib/mongo';
import { Conversation } from '@/lib/schemas/conversation';
import { Message } from '@/lib/schemas/message';
import { lookupCounterparts, toConversation, type ConvDoc, type MsgDoc } from '@/lib/messaging-server';

const MAX_CONVERSATIONS = 50;

// Conversations are created by sending the first message from a property page
// (POST /api/messages), never directly, so the landlord is always the listing's owner.
export async function GET(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectMongo();

    const convs = (await Conversation.find({
      $or: [{ tenantId: user.userId }, { landlordId: user.userId }],
    })
      .sort({ updatedAt: -1 })
      .limit(MAX_CONVERSATIONS)
      .lean()) as unknown as ConvDoc[];

    const lookup = await lookupCounterparts(convs, user.userId);

    const rows = await Promise.all(
      convs.map(async (c) => {
        const [last, unread] = await Promise.all([
          Message.findOne({ conversationId: c._id } as never).sort({ createdAt: -1 }).lean(),
          Message.countDocuments({
            conversationId: c._id,
            isRead: { $ne: true },
            senderId: { $ne: user.userId },
          } as never),
        ]);
        return toConversation(c, user.userId, {
          propertyTitle: lookup.title(c.propertyId),
          counterpartName: lookup.name(c),
          last: last as unknown as MsgDoc | null,
          unread: unread as number,
        });
      }),
    );

    rows.sort(
      (a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime(),
    );

    return NextResponse.json(rows);
  } catch (err) {
    console.error('[GET /api/messages/conversations]', err);
    return NextResponse.json(
      { message: 'Failed to fetch conversations. Please try again.' },
      { status: 500 },
    );
  }
}