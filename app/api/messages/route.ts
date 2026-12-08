import { NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { connectMongo } from '@/lib/mongo';
import { Conversation } from '@/lib/schemas/conversation';
import { Message } from '@/lib/schemas/message';
import { sendMessageSchema } from '@/lib/validation/message';
import { toMessage, type ConvDoc, type MsgDoc } from '@/lib/messaging-server';

const MAX_LENGTH = 2000;

export async function POST(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: 'Request body must be valid JSON' }, { status: 400 });
    }

    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
        .join('; ');
      return NextResponse.json({ message }, { status: 400 });
    }

    const content = parsed.data.content.trim();
    if (!content) {
      return NextResponse.json({ message: 'Write a message first' }, { status: 400 });
    }
    if (content.length > MAX_LENGTH) {
      return NextResponse.json(
        { message: `Messages can be at most ${MAX_LENGTH} characters` },
        { status: 400 },
      );
    }

    await connectMongo();

    let conversation: ConvDoc;
    let propertyId: string;

    if (parsed.data.conversationId) {
      if (!isValidObjectId(parsed.data.conversationId)) {
        return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
      }
      const existing = (await Conversation.findById(parsed.data.conversationId).lean()) as unknown as ConvDoc | null;
      if (!existing || (existing.tenantId !== user.userId && existing.landlordId !== user.userId)) {
        return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
      }
      conversation = existing;
      propertyId = existing.propertyId;
    } else {
      if (!parsed.data.propertyId) {
        return NextResponse.json(
          { message: 'propertyId is required to start a conversation' },
          { status: 400 },
        );
      }
      if (user.role !== 'TENANT') {
        return NextResponse.json(
          { message: 'Only tenant accounts can start a conversation with a landlord' },
          { status: 403 },
        );
      }

      // The landlord is always the listing's owner, whatever the browser sends.
      const property = await prisma.property.findUnique({
        where: { id: parsed.data.propertyId },
        select: { id: true, ownerId: true, status: true },
      });
      if (!property || property.status !== 'VERIFIED') {
        return NextResponse.json({ message: 'Listing not found' }, { status: 404 });
      }
      if (property.ownerId === user.userId) {
        return NextResponse.json({ message: "You can't message yourself about your own listing" }, { status: 400 });
      }

      conversation = (await Conversation.findOneAndUpdate(
        { propertyId: property.id, tenantId: user.userId, landlordId: property.ownerId },
        { $setOnInsert: { propertyId: property.id, tenantId: user.userId, landlordId: property.ownerId } },
        { upsert: true, new: true },
      ).lean()) as unknown as ConvDoc;
      propertyId = property.id;
    }

    const created = await Message.create({
      conversationId: conversation._id,
      senderId: user.userId,
      content,
      isRead: false,
    });

    // Bring this conversation to the top of both people's lists.
    try {
      await Conversation.updateOne({ _id: conversation._id }, { $set: { updatedAt: new Date() } });
    } catch (touchErr) {
      console.error('[POST /api/messages] could not update conversation time', touchErr);
    }

    // Tell the other person. This never blocks or fails the message itself.
    try {
      const recipientId =
        conversation.tenantId === user.userId ? conversation.landlordId : conversation.tenantId;
      const conversationKey = String(conversation._id);

      const alreadyUnread = await prisma.notification.findFirst({
        where: { userId: recipientId, type: 'NEW_MESSAGE', relatedId: conversationKey, isRead: false },
        select: { id: true },
      });
      if (!alreadyUnread) {
        const property = await prisma.property.findUnique({
          where: { id: propertyId },
          select: { title: true },
        });
        await prisma.notification.create({
          data: {
            userId: recipientId,
            type: 'NEW_MESSAGE',
            message: `You have a new message about "${property?.title ?? 'a property'}".`,
            relatedId: conversationKey,
          },
        });
        // EMAIL (step 3): optional "new message" email to the recipient
      }
    } catch (notifyErr) {
      console.error('[POST /api/messages] notification failed', notifyErr);
    }

    const plain = (typeof created.toObject === 'function' ? created.toObject() : created) as unknown as MsgDoc;
    return NextResponse.json(toMessage(plain), { status: 201 });
  } catch (err) {
    console.error('[POST /api/messages]', err);
    return NextResponse.json({ message: 'Could not send your message. Please try again.' }, { status: 500 });
  }
}