import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const bookings = await prisma.booking.findMany({
      where: { tenantId: user.userId },
      orderBy: { scheduledAt: 'asc' },
      include: { property: { select: { id: true, title: true, address: true, city: true, state: true } } },
    });
    return NextResponse.json(bookings);
  } catch (err) {
    console.error('[GET /api/bookings/mine]', err);
    return NextResponse.json({ message: 'Failed to load your inspections.' }, { status: 500 });
  }
}