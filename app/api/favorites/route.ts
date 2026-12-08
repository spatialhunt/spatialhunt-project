import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // ?ids=1 returns only the ids, so a property page can tell whether it is already saved.
    if (new URL(req.url).searchParams.get('ids') === '1') {
      const ids = await prisma.favorite.findMany({
        where: { userId: user.userId },
        select: { propertyId: true },
      });
      return NextResponse.json(ids);
    }

    // A listing that has since been taken down or rejected drops out of the saved list.
    const favorites = await prisma.favorite.findMany({
      where: { userId: user.userId, property: { status: { in: ['VERIFIED', 'RENTED'] } } },
      orderBy: { createdAt: 'desc' },
      include: { property: { include: { photos: { orderBy: { order: 'asc' } } } } },
    });
    return NextResponse.json(favorites);
  } catch (err) {
    console.error('[GET /api/favorites]', err);
    return NextResponse.json({ message: 'Failed to fetch saved properties.' }, { status: 500 });
  }
}