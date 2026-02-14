import { z } from 'zod';

/**
 * Lead form validation schema
 * Used for Add Lead and Edit Lead forms
 */
export const leadFormSchema = z.object({
  full_name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  email: z.string().email('Invalid email address'),
  company: z.string().min(1, 'Company is required').max(100, 'Company is too long'),
  title: z.string().max(100, 'Title is too long').optional(),
  linkedin_url: z
    .string()
    .url('Invalid LinkedIn URL')
    .optional()
    .or(z.literal('')),
  source: z.enum(['inbound', 'outbound', 'referral']).optional(),
  notes: z.string().optional(),
});

export type LeadFormData = z.infer<typeof leadFormSchema>;

/**
 * Lead search/filter schema
 */
export const leadFilterSchema = z.object({
  search: z.string().optional(),
  stage: z.string().optional(),
});

export type LeadFilterData = z.infer<typeof leadFilterSchema>;
