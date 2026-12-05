import { z } from 'zod';

export const leadSubmissionSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z.string().min(10, 'Please enter a valid phone number').max(15),
  email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  collegeId: z.string().min(1, 'College identifier is required'),
  programmeId: z.string().optional(),
  cycleId: z.string().optional(),
  exam: z.string().optional(),
  score: z.union([z.number(), z.string()]).optional(),
  ttpConsent: z.boolean().default(true),
  partnerConsent: z.boolean().default(false),
  turnstileToken: z.string().optional(),
});

export const searchFilterSchema = z.object({
  query: z.string().optional(),
  city: z.string().optional(),
  degreeType: z.enum(['all', 'mms', 'pgdm', 'mba']).optional(),
  maxFees: z.number().positive().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(12),
});

export const timelineQuerySchema = z.object({
  year: z.string().regex(/^\d{4}-\d{4}$/, 'Format must be YYYY-YYYY, e.g. 2026-2027'),
});

export const studentProfileSchema = z.object({
  fullName: z.string().min(2, 'Name is required').max(100),
  phone: z.string().min(10, 'Valid phone required').max(15),
  targetYear: z.string().default('2026-2027'),
  cetScoreTarget: z.number().min(0).max(100).optional(),
});
