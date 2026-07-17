import { z } from 'zod';
import { approvalLevelEnumSchema, claimStatusEnumSchema } from './common.dto';

export const lineItemDtoSchema = z.object({
  categoryId: z.string().uuid(),
  amount: z.number().positive(),
  dateIncurred: z.string().min(1),
  description: z.string().min(1),
});
export type LineItemDto = z.infer<typeof lineItemDtoSchema>;

export const createClaimDtoSchema = z.object({
  costCenter: z.string().optional(),
  projectCode: z.string().optional(),
  lineItems: z.array(lineItemDtoSchema).min(1),
  submit: z.boolean().optional(),
});
export type CreateClaimDto = z.infer<typeof createClaimDtoSchema>;

export const editClaimDtoSchema = z.object({
  costCenter: z.string().optional(),
  projectCode: z.string().optional(),
  lineItems: z.array(lineItemDtoSchema).optional(),
});
export type EditClaimDto = z.infer<typeof editClaimDtoSchema>;

export const approvalActionDtoSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'RETURN_FOR_CORRECTION']),
  comments: z.string().optional(),
});
export type ApprovalActionDto = z.infer<typeof approvalActionDtoSchema>;

export const reassignDtoSchema = z.object({
  level: approvalLevelEnumSchema,
  newApproverId: z.string().uuid(),
});
export type ReassignDto = z.infer<typeof reassignDtoSchema>;

export const reimburseDtoSchema = z.object({
  paymentRef: z.string().optional(),
});
export type ReimburseDto = z.infer<typeof reimburseDtoSchema>;

export const categoryDtoSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  policyLimit: z.number().nonnegative().optional(),
});
export type CategoryDto = z.infer<typeof categoryDtoSchema>;

export const updateCategoryDtoSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  policyLimit: z.number().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateCategoryDto = z.infer<typeof updateCategoryDtoSchema>;

export const slaConfigDtoSchema = z.object({
  level: approvalLevelEnumSchema,
  daysToAct: z.number().int().positive(),
  escalationDays: z.number().int().positive(),
  escalateToUserId: z.string().uuid().optional(),
});
export type SlaConfigDto = z.infer<typeof slaConfigDtoSchema>;

export const claimListQuerySchema = z.object({
  status: claimStatusEnumSchema.optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});
export type ClaimListQuery = z.infer<typeof claimListQuerySchema>;

export const orgWideClaimListQuerySchema = claimListQuerySchema.extend({
  approverId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  minAmount: z.string().optional(),
  maxAmount: z.string().optional(),
});
export type OrgWideClaimListQuery = z.infer<typeof orgWideClaimListQuerySchema>;
