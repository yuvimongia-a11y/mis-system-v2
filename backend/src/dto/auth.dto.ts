import { z } from 'zod';
import { roleEnumSchema } from './common.dto';

export const loginDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginDto = z.infer<typeof loginDtoSchema>;

export const registerDtoSchema = z.object({
  employeeCode: z.string().min(1),
  fullName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  roles: z.array(roleEnumSchema).optional(),
  departmentId: z.string().uuid().optional(),
  l1ApproverId: z.string().uuid().optional(),
  l2ApproverId: z.string().uuid().optional(),
});
export type RegisterDto = z.infer<typeof registerDtoSchema>;

export const refreshDtoSchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshDto = z.infer<typeof refreshDtoSchema>;
