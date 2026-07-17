import { z } from 'zod';
import { assetStatusEnumSchema } from './common.dto';

export const registerAssetDtoSchema = z.object({
  category: z.string().min(1),
  makeModel: z.string().min(1),
  serialNumber: z.string().min(1),
  purchaseDate: z.string().min(1),
  purchaseCost: z.number().nonnegative(),
  warrantyExpiry: z.string().optional(),
  condition: z.string().optional(),
});
export type RegisterAssetDto = z.infer<typeof registerAssetDtoSchema>;

export const issueAssetDtoSchema = z.object({
  employeeId: z.string().uuid(),
  issueCondition: z.string().min(1),
});
export type IssueAssetDto = z.infer<typeof issueAssetDtoSchema>;

export const returnAssetDtoSchema = z.object({
  returnCondition: z.string().min(1),
});
export type ReturnAssetDto = z.infer<typeof returnAssetDtoSchema>;

export const transferAssetDtoSchema = z.object({
  toEmployeeId: z.string().uuid(),
  condition: z.string().min(1),
});
export type TransferAssetDto = z.infer<typeof transferAssetDtoSchema>;

export const maintenanceDtoSchema = z.object({
  description: z.string().min(1),
  cost: z.number().nonnegative().optional(),
  vendor: z.string().optional(),
  date: z.string().optional(),
});
export type MaintenanceDto = z.infer<typeof maintenanceDtoSchema>;

export const retireAssetDtoSchema = z.object({
  reason: z.string().min(1),
});
export type RetireAssetDto = z.infer<typeof retireAssetDtoSchema>;

export const lostDamagedDtoSchema = z.object({
  type: z.enum(['LOST', 'DAMAGED']),
  details: z.string().min(1),
});
export type LostDamagedDto = z.infer<typeof lostDamagedDtoSchema>;

export const assetListQuerySchema = z.object({
  category: z.string().optional(),
  status: assetStatusEnumSchema.optional(),
  employeeId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});
export type AssetListQuery = z.infer<typeof assetListQuerySchema>;
