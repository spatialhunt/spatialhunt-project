import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { connectMongo } from '@/lib/mongo';
import { Conversation } from '@/lib/schemas/conversation';
import { Message } from '@/lib/schemas/message';
import {
  lookupCounterparts,
  toConversation,
  toMessage,
  type ConvDoc,
  type MsgDoc,
} from '@/lib/messaging-server';

const MAX_MESSAGES = 500;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectMongo();

    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }
    const conv = (await Conversation.findById(id).lean()) as unknown as ConvDoc | null;
    // Someone who isn't in the conversation gets the same answer as a missing one.
    if (!conv || (conv.tenantId !== user.userId && conv.landlordId !== user.userId)) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }

    // Newest messages first so a very long chat keeps its latest ones, then back to reading order.
    const newestFirst = (await Message.find({ conversationId: id } as never)
      .sort({ createdAt: -1 })
      .limit(MAX_MESSAGES)
      .lean()) as unknown as MsgDoc[];
    const messages = newestFirst.reverse();

    // Opening the chat counts as reading what the other person sent.
    await Message.updateMany(
      { conversationId: id, senderId: { $ne: user.userId }, isRead: { $ne: true } } as never,
      { $set: { isRead: true } },
    );
    try {
      await prisma.notification.updateMany({
        where: { userId: user.userId, type: 'NEW_MESSAGE', relatedId: id, isRead: false },
        data: { isRead: true },
      });
    } catch (notifyErr) {
      console.error('[GET /api/messages/conversations/:id] notification update failed', notifyErr);
    }

    const lookup = await lookupCounterparts([conv], user.userId);
    const last = messages.length ? messages[messages.length - 1] : null;

    return NextResponse.json({
      conversation: toConversation(conv, user.userId, {
        propertyTitle: lookup.title(conv.propertyId),
        counterpartName: lookup.name(conv),
        last,
        unread: 0,
      }),
      messages: messages.map(toMessage),
    });
  } catch (err) {
    console.error('[GET /api/messages/conversations/:id]', err);
    return NextResponse.json({ message: 'Failed to load this conversation. Please try again.' }, { status: 500 });
  }
}