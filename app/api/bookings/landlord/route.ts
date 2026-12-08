import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { displayName } from '@/lib/display-name';

export async function GET(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'LANDLORD') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const bookings = await prisma.booking.findMany({
      where: { property: { ownerId: user.userId } },
      orderBy: { scheduledAt: 'asc' },
      include: {
        property: { select: { id: true, title: true, address: true, city: true, state: true } },
        tenant: { select: { fullName: true } }, // a name only, never an email or phone number
      },
    });

    return NextResponse.json(
      bookings.map(({ tenant, ...b }: { tenant: { fullName: string } | null } & Record<string, unknown>) => ({
        ...b,
        tenantName: displayName(tenant?.fullName, 'Tenant'),
      })),
    );
  } catch (err) {
    console.error('[GET /api/bookings/landlord]', err);
    return NextResponse.json({ message: 'Failed to load your inspections.' }, { status: 500 });
  }
}