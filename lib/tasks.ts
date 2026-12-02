import { z } from 'zod';
import { isDate } from './schedule.ts';
export const taskSchema = z.object({
  id: z.string().max(100), title: z.string().trim().min(1).max(120),
  date: z.string().refine(isDate, 'Use a valid date.'), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  minutes: z.number().int().min(1).max(600), category: z.enum(['violet','blue','green','peach']), done: z.boolean(),
  kind: z.enum(['task','event']).optional(), location: z.string().max(300).optional(),
  notes: z.string().max(1500).optional(), session: z.string().datetime().optional(),
});
export type PlannerTask = z.infer<typeof taskSchema>;
