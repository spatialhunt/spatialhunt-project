import { z } from 'zod';

const dateTime = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Enter a valid date and time' });

export const createBookingSchema = z.object({
  propertyId: z.string().min(1, 'propertyId is required'),
  scheduledAt: dateTime,
});

// Tenants can only cancel (DECLINED). Landlords can accept, decline or complete.
export const updateBookingStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'DECLINED', 'COMPLETED'], {
    message: 'Status must be CONFIRMED, DECLINED or COMPLETED',
  }),
});