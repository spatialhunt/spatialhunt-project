import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const verification = await prisma.verification.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        property: {
          select: {
            id: true,
            title: true,
            address: true,
            city: true,
            state: true,
            price: true,
            photos: { orderBy: { order: 'asc' } },
          },
        },
      },
    });
    if (!verification) {
      return NextResponse.json({ message: 'Verification not found' }, { status: 404 });
    }

    const idApproved = await prisma.verification.findFirst({
      where: { userId: verification.userId, type: 'LANDLORD_ID', status: 'APPROVED' },
      select: { id: true },
    });

    return NextResponse.json({ ...verification, ownerIdApproved: Boolean(idApproved) });
  } catch (err) {
    console.error('[GET /api/verifications/:id]', err);
    return NextResponse.json({ message: 'Failed to load verification.' }, { status: 500 });
  }
}