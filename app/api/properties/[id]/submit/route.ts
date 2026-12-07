import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { getPropertyOwnedOrThrow } from '@/lib/ownership';

async function submitForVerification(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const result = await getPropertyOwnedOrThrow(id, user.userId);
    if ('error' in result) {
      return NextResponse.json({ message: result.error }, { status: result.status });
    }
    const { property } = result;

    if (property.status !== 'DRAFT' && property.status !== 'REJECTED') {
      return NextResponse.json(
        { message: 'Only draft or rejected listings can be submitted for verification' },
        { status: 400 },
      );
    }

    const photos = await prisma.propertyPhoto.findMany({
      where: { propertyId: id },
      orderBy: { order: 'asc' },
    });
    const images = photos.filter((p) => !p.isWalkthroughVideo);
    const video = photos.find((p) => p.isWalkthroughVideo);
    if (images.length === 0) {
      return NextResponse.json(
        { message: 'Add at least one photo before submitting your listing' },
        { status: 400 },
      );
    }

    const alreadyPending = await prisma.verification.findFirst({
      where: { propertyId: id, type: 'PROPERTY_WALKTHROUGH', status: 'PENDING' },
      select: { id: true },
    });

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.property.update({
        where: { id },
        data: { status: 'PENDING_VERIFICATION' },
      });

      if (!alreadyPending) {
        await tx.verification.create({
          data: {
            userId: user.userId,
            propertyId: id,
            type: 'PROPERTY_WALKTHROUGH',
            documentUrl: video?.url ?? images[0].url,
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: user.userId,
          type: 'LISTING_SUBMITTED',
          message: `We've received your listing "${p.title}". Our team will review it and contact you with the next steps.`,
          relatedId: id,
        },
      });

      return p;
    });

    // EMAIL (step 3): "We've Received Your Property Listing Request"

    return NextResponse.json(updated);
  } catch (err) {
    console.error('[submit property]', err);
    return NextResponse.json(
      { message: 'Failed to submit listing. Please try again.' },
      { status: 500 },
    );
  }
}

export const POST = submitForVerification;
export const PATCH = submitForVerification;