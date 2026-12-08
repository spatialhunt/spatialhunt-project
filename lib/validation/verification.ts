import { z } from 'zod';

const httpUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), {
    message: 'Link must start with http:// or https://',
  });

export const createVerificationSchema = z.object({
  type: z.enum(['LANDLORD_ID', 'PROPERTY_WALKTHROUGH']),
  documentUrl: httpUrl,
  propertyId: z.string().optional(),
});

export const reviewVerificationSchema = z
  .object({
    status: z.enum(['APPROVED', 'REJECTED']),
    reviewNotes: z.string().trim().optional(),
  })
  .refine((d) => d.status !== 'REJECTED' || (d.reviewNotes?.length ?? 0) >= 10, {
    message: 'Tell the landlord what is missing or wrong (at least 10 characters).',
    path: ['reviewNotes'],
  });