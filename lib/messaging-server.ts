import { prisma } from '@/lib/prisma';
import { displayName } from '@/lib/display-name';
import type { Conversation as ConversationDto, Message as MessageDto } from '@/lib/types';

// Raw documents as they come out of MongoDB with .lean()
export type ConvDoc = {
  _id: unknown;
  propertyId: string;
  tenantId: string;
  landlordId: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type MsgDoc = {
  _id: unknown;
  conversationId: unknown;
  senderId: string;
  content: string;
  isRead?: boolean;
  createdAt?: Date;
};

function createdAtOf(doc: { _id: unknown; createdAt?: Date }): Date {
  if (doc.createdAt) return new Date(doc.createdAt);
  // Older documents may have no createdAt; a MongoDB id carries its creation time.
  const id = doc._id as { getTimestamp?: () => Date } | undefined;
  return id?.getTimestamp ? id.getTimestamp() : new Date(0);
}

/** The shape the website expects: plain string ids and ISO dates. */
export function toMessage(m: MsgDoc): MessageDto {
  return {
    id: String(m._id),
    conversationId: String(m.conversationId),
    senderId: m.senderId,
    content: m.content,
    isRead: Boolean(m.isRead),
    createdAt: createdAtOf(m).toISOString(),
  };
}

export type ConversationLookup = {
  title: (propertyId: string) => string | undefined;
  name: (c: ConvDoc) => string | undefined;
};

/** Property titles and the other person's name for a batch of conversations. */
export async function lookupCounterparts(convs: ConvDoc[], viewerId: string): Promise<ConversationLookup> {
  const propertyIds = [...new Set(convs.map((c) => c.propertyId))];
  const otherIds = [...new Set(convs.map((c) => (c.tenantId === viewerId ? c.landlordId : c.tenantId)))];

  const [properties, users] = await Promise.all([
    propertyIds.length
      ? prisma.property.findMany({ where: { id: { in: propertyIds } }, select: { id: true, title: true } })
      : [],
    otherIds.length
      ? prisma.user.findMany({ where: { id: { in: otherIds } }, select: { id: true, fullName: true } })
      : [],
  ]);

  const titles = new Map<string, string>(
    (properties as { id: string; title: string }[]).map((p) => [p.id, p.title]),
  );
  const names = new Map<string, string>(
    (users as { id: string; fullName: string }[]).map((u) => [u.id, displayName(u.fullName)]),
  );

  return {
    title: (propertyId) => titles.get(propertyId),
    name: (c) => names.get(c.tenantId === viewerId ? c.landlordId : c.tenantId),
  };
}

export function toConversation(
  c: ConvDoc,
  viewerId: string,
  ctx: { propertyTitle?: string; counterpartName?: string; last?: MsgDoc | null; unread?: number },
): ConversationDto {
  const viewerIsTenant = c.tenantId === viewerId;
  const updated = c.updatedAt ?? (ctx.last ? createdAtOf(ctx.last) : createdAtOf(c));
  return {
    id: String(c._id),
    propertyId: c.propertyId,
    tenantId: c.tenantId,
    landlordId: c.landlordId,
    propertyTitle: ctx.propertyTitle ?? 'Property',
    counterpartName: ctx.counterpartName ?? (viewerIsTenant ? 'Landlord' : 'Tenant'),
    lastMessage: ctx.last?.content,
    lastMessageFromSelf: ctx.last ? ctx.last.senderId === viewerId : undefined,
    unreadCount: ctx.unread ?? 0,
    createdAt: createdAtOf(c).toISOString(),
    updatedAt: new Date(updated).toISOString(),
  };
}