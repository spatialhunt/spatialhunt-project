import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { z } from 'zod/v4';

// Same rules as sign-up, so a password that works there works here.
const schema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export async function POST(req: Request) {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ message: 'You must be signed in to change your password.' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: 'Request body must be valid JSON' }, { status: 400 });
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? 'Invalid request.' },
        { status: 400 },
      );
    }
    const { currentPassword, newPassword } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: authUser.userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) {
      return NextResponse.json({ message: 'Account not found.' }, { status: 404 });
    }

    // 400, not 401: the person is signed in, they just typed the wrong current password.
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return NextResponse.json({ message: 'Your current password is incorrect.' }, { status: 400 });
    }
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { message: 'Choose a new password that is different from your current one.' },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'PASSWORD_CHANGED',
          message: "Your password was changed. If this wasn't you, contact support straight away.",
        },
      });
      await tx.auditLog.create({
        data: { userId: user.id, action: 'PASSWORD_CHANGED', entityType: 'User', entityId: user.id },
      });
    });

    // EMAIL (step 3): "your password was changed" security email

    return NextResponse.json({ message: 'Password updated.' });
  } catch (err) {
    console.error('[POST /api/auth/change-password]', err);
    return NextResponse.json({ message: 'Could not change your password. Please try again.' }, { status: 500 });
  }
}