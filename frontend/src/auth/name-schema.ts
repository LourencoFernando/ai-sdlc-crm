import { z } from 'zod';

/** The rules for a name, the same the first time and when changing it (U6). */
export const nameSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Use 80 characters or fewer'),
});
export type NameValues = z.infer<typeof nameSchema>;
