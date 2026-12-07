import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const { propertyId } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'TENANT') {
      return NextResponse.json({ message: 'Saving properties is available to tenant accounts' }, { status: 403 });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, status: true },
    });
    if (!property || property.status !== 'VERIFIED') {
      return NextResponse.json({ message: 'Property not found' }, { status: 404 });
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_propertyId: { userId: user.userId, propertyId } },
    });
    if (existing) {
      return NextResponse.json(existing); // already saved, nothing more to do
    }

    try {
      const favorite = await prisma.favorite.create({ data: { userId: user.userId, propertyId } });
      return NextResponse.json(favorite, { status: 201 });
    } catch (createErr) {
      // A double-click can race past the check above; the unique index catches it.
      if ((createErr as { code?: string } | null)?.code === 'P2002') {
        return NextResponse.json({ message: 'Saved' });
      }
      throw createErr;
    }
  } catch (err) {
    console.error('[POST /api/favorites/:propertyId]', err);
    return NextResponse.json({ message: 'Could not save this property. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  try {
    const { propertyId } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Removing something that is already gone is fine.
    await prisma.favorite.deleteMany({ where: { userId: user.userId, propertyId } });
    return NextResponse.json({ message: 'Removed' });
  } catch (err) {
    console.error('[DELETE /api/favorites/:propertyId]', err);
    return NextResponse.json({ message: 'Could not remove this property. Please try again.' }, { status: 500 });
  }
}