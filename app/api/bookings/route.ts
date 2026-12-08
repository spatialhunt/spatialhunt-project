import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createBookingSchema } from '@/lib/validation/booking';
import { displayName } from '@/lib/display-name';
import { formatDateTime } from '@/lib/time';

const MIN_NOTICE_MS = 60 * 60 * 1000; // at least an hour from now
const MAX_AHEAD_MS = 90 * 24 * 60 * 60 * 1000; // no more than 90 days out

export async function POST(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'TENANT') {
      return NextResponse.json(
        { message: 'Only tenant accounts can request an inspection' },
        { status: 403 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: 'Request body must be valid JSON' }, { status: 400 });
    }

    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
        .join('; ');
      return NextResponse.json({ message }, { status: 400 });
    }

    const when = new Date(parsed.data.scheduledAt);
    const now = Date.now();
    if (when.getTime() < now + MIN_NOTICE_MS) {
      return NextResponse.json({ message: 'Pick a time at least one hour from now' }, { status: 400 });
    }
    if (when.getTime() > now + MAX_AHEAD_MS) {
      return NextResponse.json({ message: 'Pick a time within the next 90 days' }, { status: 400 });
    }

    const property = await prisma.property.findUnique({
      where: { id: parsed.data.propertyId },
      select: { id: true, title: true, ownerId: true, status: true },
    });
    if (!property || property.status !== 'VERIFIED') {
      return NextResponse.json({ message: 'Listing not found' }, { status: 404 });
    }
    if (property.ownerId === user.userId) {
      return NextResponse.json({ message: "You can't request an inspection of your own listing" }, { status: 400 });
    }

    const open = await prisma.booking.findFirst({
      where: {
        propertyId: property.id,
        tenantId: user.userId,
        status: { in: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'] },
        scheduledAt: { gte: new Date() },
      },
      select: { id: true },
    });
    if (open) {
      return NextResponse.json(
        { message: 'You already have an inspection requested or booked for this property. Cancel it first to pick another time.' },
        { status: 409 },
      );
    }

    const tenant = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { fullName: true },
    });

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: { propertyId: property.id, tenantId: user.userId, scheduledAt: when },
        include: { property: { select: { id: true, title: true, address: true, city: true, state: true } } },
      });
      await tx.notification.create({
        data: {
          userId: property.ownerId,
          type: 'INSPECTION_REQUESTED',
          message: `${displayName(tenant?.fullName, 'A tenant')} requested an inspection of "${property.title}" for ${formatDateTime(when)}.`,
          relatedId: created.id,
        },
      });
      return created;
    });

    // EMAIL (step 3): tell the landlord, and send the tenant a confirmation

    return NextResponse.json(booking, { status: 201 });
  } catch (err) {
    console.error('[POST /api/bookings]', err);
    return NextResponse.json({ message: 'Failed to create the inspection request. Please try again.' }, { status: 500 });
  }
}