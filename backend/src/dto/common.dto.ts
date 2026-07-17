import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const ROLE_VALUES = ['EMPLOYEE', 'L1_APPROVER', 'L2_APPROVER', 'FINANCE', 'ADMIN'] as const;
export const roleEnumSchema = z.enum(ROLE_VALUES);

export const CLAIM_STATUS_VALUES = [
  'DRAFT',
  'SUBMITTED',
  'PENDING_L1',
  'PENDING_L2',
  'APPROVED',
  'REJECTED',
  'RETURNED_FOR_CORRECTION',
  'REIMBURSED',
  'WITHDRAWN',
] as const;
export const claimStatusEnumSchema = z.enum(CLAIM_STATUS_VALUES);

export const APPROVAL_LEVEL_VALUES = ['L1', 'L2'] as const;
export const approvalLevelEnumSchema = z.enum(APPROVAL_LEVEL_VALUES);

export const ASSET_STATUS_VALUES = [
  'IN_STOCK',
  'ISSUED',
  'UNDER_MAINTENANCE',
  'RETIRED',
  'LOST',
  'DAMAGED',
] as const;
export const assetStatusEnumSchema = z.enum(ASSET_STATUS_VALUES);
