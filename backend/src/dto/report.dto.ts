import { z } from 'zod';

export const reportDateRangeQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  format: z.enum(['json', 'csv', 'xlsx', 'pdf']).optional(),
});
export type ReportDateRangeQuery = z.infer<typeof reportDateRangeQuerySchema>;
