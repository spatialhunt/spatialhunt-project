import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { reviewVerificationSchema } from '@/lib/validation/verification';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const admin = getAuthUser(req);
    if (!admin) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (admin.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: 'Request body must be valid JSON' }, { status: 400 });
    }

    const parsed = reviewVerificationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? 'Invalid request' },
        { status: 400 },
      );
    }
    const { status } = parsed.data;
    const notes = parsed.data.reviewNotes?.trim() || null;

    const verification = await prisma.verification.findUnique({
      where: { id },
      include: { property: { select: { id: true, title: true } } },
    });
    if (!verification) {
      return NextResponse.json({ message: 'Verification not found' }, { status: 404 });
    }
    if (verification.status !== 'PENDING') {
      return NextResponse.json(
        { message: 'This verification has already been reviewed' },
        { status: 409 },
      );
    }

    const isId = verification.type === 'LANDLORD_ID';

    // A listing can't go live until its owner's identity is approved
    if (status === 'APPROVED' && !isId) {
      const idApproved = await prisma.verification.findFirst({
        where: { userId: verification.userId, type: 'LANDLORD_ID', status: 'APPROVED' },
        select: { id: true },
      });
      if (!idApproved) {
        return NextResponse.json(
          { message: "Approve this landlord's identity verification first, then approve the listing." },
          { status: 409 },
        );
      }
    }

    const title = verification.property?.title ?? 'your property';
    const message =
      status === 'APPROVED'
        ? isId
          ? 'Your identity has been verified. You can now submit listings for review.'
          : `Good news! "${title}" has been verified and is now visible to tenants.`
        : isId
          ? `We need a little more information to verify your identity: ${notes}`
          : `We need a little more information about "${title}": ${notes}`;

    const updated = await prisma.$transaction(async (tx) => {
      const v = await tx.verification.update({
        where: { id },
        data: {
          status,
          reviewNotes: notes,
          reviewedById: admin.userId,
          reviewedAt: new Date(),
        },
      });

      if (status === 'APPROVED' && isId) {
        await tx.user.update({ where: { id: verification.userId }, data: { isVerified: true } });
      }
      if (!isId && verification.propertyId) {
        await tx.property.update({
          where: { id: verification.propertyId },
          data: { status: status === 'APPROVED' ? 'VERIFIED' : 'REJECTED' },
        });
      }

      await tx.notification.create({
        data: {
          userId: verification.userId,
          type: status === 'APPROVED' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
          message,
          relatedId: verification.propertyId ?? verification.id,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: admin.userId,
          action: `VERIFICATION_${status}`,
          entityType: 'Verification',
          entityId: id,
          metadata: { type: verification.type, propertyId: verification.propertyId },
        },
      });

      return v;
    });

    // EMAIL (step 3): "Good News! Your Property Has Been Verified" or
    // "Action Required: We Need a Little More Information About Your Property"

    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PATCH /api/verifications/:id/review]', err);
    return NextResponse.json({ message: 'Failed to save the review. Please try again.' }, { status: 500 });
  }
}