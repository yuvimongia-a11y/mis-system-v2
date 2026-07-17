import { z } from 'zod';
import { roleEnumSchema } from './common.dto';

export const updateUserDtoSchema = z.object({
  fullName: z.string().min(1).optional(),
  roles: z.array(roleEnumSchema).optional(),
  departmentId: z.string().uuid().nullable().optional(),
  l1ApproverId: z.string().uuid().nullable().optional(),
  l2ApproverId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateUserDto = z.infer<typeof updateUserDtoSchema>;

export const resetPasswordDtoSchema = z.object({
  newPassword: z.string().min(6),
});
export type ResetPasswordDto = z.infer<typeof resetPasswordDtoSchema>;

export const createDepartmentDtoSchema = z.object({
  name: z.string().min(1),
});
export type CreateDepartmentDto = z.infer<typeof createDepartmentDtoSchema>;

export const userListQuerySchema = z.object({
  search: z.string().optional(),
  role: roleEnumSchema.optional(),
  departmentId: z.string().uuid().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});
export type UserListQuery = z.infer<typeof userListQuerySchema>;
