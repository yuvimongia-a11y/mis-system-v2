import { Prisma } from '@prisma/client';
import { auditLogRepository } from '../repositories/notification.repository';

export interface AuditLogParams {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export const auditService = {
  async log(params: AuditLogParams): Promise<void> {
    await auditLogRepository.create({
      ...(params.userId ? { user: { connect: { id: params.userId } } } : {}),
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata as Prisma.InputJsonValue | undefined,
      ipAddress: params.ipAddress,
    });
  },
};
