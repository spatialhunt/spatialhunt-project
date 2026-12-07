import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createPropertySchema } from '@/lib/validation/property';

// What was verified. Once a listing is VERIFIED these can't change without re-review.
const LOCKED_WHEN_VERIFIED = ['address', 'city', 'state', 'type', 'bedrooms', 'bathrooms'] as const;

// Every editable field, and deliberately no `status` or `ownerId`.
const updateSchema = createPropertySchema.partial();

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        photos: { orderBy: { order: 'asc' } },
        owner: { select: { fullName: true, createdAt: true } }, // never the phone number
      },
    });
    if (!property) {
      return NextResponse.json({ message: 'Property not found' }, { status: 404 });
    }

    // Only verified listings are public. Owners and admins can see their own unreviewed ones.
    if (property.status !== 'VERIFIED') {
      let viewer: ReturnType<typeof getAuthUser> = null;
      try {
        viewer = getAuthUser(req);
      } catch {
        viewer = null;
      }
      const canSee = viewer && (viewer.role === 'ADMIN' || viewer.userId === property.ownerId);
      if (!canSee) {
        return NextResponse.json({ message: 'Property not found' }, { status: 404 });
      }
    }

    const [idCheck, ownerListingCount] = await Promise.all([
      prisma.verification.findFirst({
        where: { userId: property.ownerId, type: 'LANDLORD_ID', status: 'APPROVED' },
        select: { id: true },
      }),
      prisma.property.count({ where: { ownerId: property.ownerId, status: 'VERIFIED' } }),
    ]);

    return NextResponse.json({ ...property, ownerVerified: Boolean(idCheck), ownerListingCount });
  } catch (err) {
    console.error('[GET /api/properties/:id]', err);
    return NextResponse.json({ message: 'Failed to fetch property.' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const current = await prisma.property.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ message: 'Property not found' }, { status: 404 });
    }
    if (current.ownerId !== user.userId) {
      return NextResponse.json({ message: 'You do not own this property' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: 'Request body must be valid JSON' }, { status: 400 });
    }
    const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

    // Landlords can't change a listing's status. The one exception: taking a live listing down.
    const wantsDeactivate = raw.status === 'DRAFT' && current.status === 'VERIFIED';
    if (raw.status !== undefined && raw.status !== current.status && !wantsDeactivate) {
      return NextResponse.json(
        { message: "A listing's status can't be changed this way. Submit it for review instead." },
        { status: 400 },
      );
    }

    if (current.status === 'PENDING_VERIFICATION') {
      return NextResponse.json(
        { message: 'This listing is being reviewed and can’t be edited right now.' },
        { status: 409 },
      );
    }
    if (current.status === 'RENTED') {
      return NextResponse.json({ message: 'Rented listings can’t be edited.' }, { status: 409 });
    }

    if (wantsDeactivate) {
      const deactivated = await prisma.property.update({
        where: { id },
        data: { status: 'DRAFT' },
      });
      return NextResponse.json(deactivated);
    }

    const parsed = updateSchema.safeParse(raw);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
        .join('; ');
      return NextResponse.json({ message }, { status: 400 });
    }
    const data = parsed.data;

    if (current.status === 'VERIFIED') {
      const changed = LOCKED_WHEN_VERIFIED.filter(
        (k) => data[k] !== undefined && data[k] !== current[k],
      );
      if (changed.length > 0) {
        return NextResponse.json(
          {
            message: `This listing is verified, so its ${changed.join(', ')} can’t be changed. Deactivate it, make your changes, and submit it for review again.`,
          },
          { status: 409 },
        );
      }
    }

    const updated = await prisma.property.update({ where: { id }, data });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PATCH /api/properties/:id]', err);
    return NextResponse.json({ message: 'Failed to update property.' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const current = await prisma.property.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ message: 'Property not found' }, { status: 404 });
    }
    if (current.ownerId !== user.userId) {
      return NextResponse.json({ message: 'You do not own this property' }, { status: 403 });
    }
    if (current.status !== 'DRAFT' && current.status !== 'REJECTED') {
      return NextResponse.json(
        { message: 'Only drafts and rejected listings can be deleted. Deactivate a live listing instead.' },
        { status: 409 },
      );
    }

    await prisma.$transaction([
      prisma.verification.deleteMany({ where: { propertyId: id } }),
      prisma.favorite.deleteMany({ where: { propertyId: id } }),
      prisma.property.delete({ where: { id } }), // photos cascade
    ]);
    return NextResponse.json({ message: 'Deleted' });
  } catch (err) {
    console.error('[DELETE /api/properties/:id]', err);
    return NextResponse.json({ message: 'Failed to delete property.' }, { status: 500 });
  }
}