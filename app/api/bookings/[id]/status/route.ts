import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { updateBookingStatusSchema } from '@/lib/validation/booking';
import { formatDateTime } from '@/lib/time';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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
    const parsed = updateBookingStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? 'Invalid request' },
        { status: 400 },
      );
    }
    const next = parsed.data.status;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { property: { select: { id: true, title: true, ownerId: true } } },
    });
    const isOwner = booking?.property.ownerId === user.userId;
    const isTenant = booking?.tenantId === user.userId;
    // Anyone else gets the same answer as a booking that doesn't exist.
    if (!booking || (!isOwner && !isTenant)) {
      return NextResponse.json({ message: 'Inspection not found' }, { status: 404 });
    }

    const current = booking.status as string;
    if (current === 'COMPLETED' || current === 'DECLINED') {
      return NextResponse.json(
        { message: `This inspection is already ${current === 'COMPLETED' ? 'complete' : 'cancelled'} and can't be changed.` },
        { status: 409 },
      );
    }

    if (isTenant) {
      if (next !== 'DECLINED') {
        return NextResponse.json({ message: 'You can only cancel an inspection you requested' }, { status: 403 });
      }
    } else {
      if (next === 'CONFIRMED' && current !== 'REQUESTED' && current !== 'RESCHEDULED') {
        return NextResponse.json({ message: 'Only a pending request can be accepted' }, { status: 409 });
      }
      if (next === 'COMPLETED') {
        if (current !== 'CONFIRMED') {
          return NextResponse.json({ message: 'Only a confirmed inspection can be marked complete' }, { status: 409 });
        }
        if (booking.scheduledAt.getTime() > Date.now()) {
          return NextResponse.json({ message: 'You can mark an inspection complete after its scheduled time' }, { status: 409 });
        }
      }
    }

    const title = booking.property.title;
    const when = formatDateTime(booking.scheduledAt);
    let notify: { userId: string; type: string; message: string } | null;
    if (isTenant) {
      notify = {
        userId: booking.property.ownerId,
        type: 'INSPECTION_CANCELLED',
        message: `The inspection of "${title}" on ${when} was cancelled by the tenant.`,
      };
    } else if (next === 'CONFIRMED') {
      notify = {
        userId: booking.tenantId,
        type: 'INSPECTION_CONFIRMED',
        message: `Your inspection of "${title}" on ${when} is confirmed.`,
      };
    } else if (next === 'DECLINED') {
      notify = {
        userId: booking.tenantId,
        type: 'INSPECTION_DECLINED',
        message: `The landlord can't do your inspection of "${title}" on ${when}. You can request another time from the listing.`,
      };
    } else {
      notify = {
        userId: booking.tenantId,
        type: 'INSPECTION_COMPLETED',
        message: `Your inspection of "${title}" has been marked complete.`,
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.booking.update({
        where: { id },
        data: { status: next },
        include: { property: { select: { id: true, title: true, address: true, city: true, state: true } } },
      });
      await tx.notification.create({ data: { ...notify, relatedId: id } });
      return u;
    });

    // EMAIL (step 3): optional email to the other person

    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PATCH /api/bookings/:id/status]', err);
    return NextResponse.json({ message: 'Failed to update the inspection. Please try again.' }, { status: 500 });
  }
}