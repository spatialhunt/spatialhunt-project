import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createPropertySchema } from '@/lib/validation/property';
import { PropertyType } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const city      = searchParams.get('city');
    const location  = searchParams.get('location')?.trim();
    const minPrice  = searchParams.get('minPrice');
    const maxPrice  = searchParams.get('maxPrice');
    const type      = searchParams.get('type');
    const bedrooms  = searchParams.get('bedrooms');

    const properties = await prisma.property.findMany({
      where: {
        status: 'VERIFIED',
        ...(city     && { city: { equals: city, mode: 'insensitive' as const } }),
        // Free text from the search boxes: matches the city, state, street address or title.
        ...(location && {
          OR: [
            { city:    { contains: location, mode: 'insensitive' as const } },
            { state:   { contains: location, mode: 'insensitive' as const } },
            { address: { contains: location, mode: 'insensitive' as const } },
            { title:   { contains: location, mode: 'insensitive' as const } },
          ],
        }),
        ...(type     && { type: type as PropertyType }),
        ...(bedrooms && { bedrooms: Number(bedrooms) }),
        ...(minPrice || maxPrice
          ? {
              price: {
                ...(minPrice && { gte: Number(minPrice) }),
                ...(maxPrice && { lte: Number(maxPrice) }),
              },
            }
          : {}),
      },
      include: { photos: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json(properties);
  } catch (err) {
    console.error('[GET /api/properties]', err);
    return NextResponse.json(
      { message: 'Failed to fetch properties. Please try again.' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (user.role !== 'LANDLORD') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const body   = await req.json();
    const parsed = createPropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.error.issues }, { status: 400 });
    }

    const property = await prisma.property.create({
      data: { ...parsed.data, ownerId: user.userId },
    });

    return NextResponse.json(property, { status: 201 });
  } catch (err) {
    console.error('[POST /api/properties]', err);
    return NextResponse.json(
      { message: 'Failed to create property. Please try again.' },
      { status: 500 },
    );
  }
}
