import { Prisma, AssetStatus, AssetEventType } from '@prisma/client';
import prisma from '../config/prisma';

export interface AssetListFilters {
  category?: string;
  status?: AssetStatus;
  employeeId?: string;
  search?: string;
}

export const assetRepository = {
  create(data: Prisma.AssetCreateInput) {
    return prisma.asset.create({ data });
  },

  findById(id: string) {
    return prisma.asset.findUnique({ where: { id } });
  },

  update(id: string, data: Prisma.AssetUpdateInput) {
    return prisma.asset.update({ where: { id }, data });
  },

  async findMany(filters: AssetListFilters, skip: number, take: number) {
    const where: Prisma.AssetWhereInput = {
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search ? { assetTag: { contains: filters.search, mode: 'insensitive' } } : {}),
      ...(filters.employeeId ? { assignments: { some: { employeeId: filters.employeeId, isActive: true } } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          assignments: {
            where: { isActive: true },
            include: { employee: { select: { fullName: true, employeeCode: true } } },
          },
        },
      }),
      prisma.asset.count({ where }),
    ]);
    return { items, total };
  },

  findByIdWithHistory(id: string) {
    return prisma.asset.findUnique({
      where: { id },
      include: {
        assignments: {
          include: { employee: { select: { fullName: true, employeeCode: true } } },
          orderBy: { issueDate: 'asc' },
        },
        maintenance: { orderBy: { date: 'asc' } },
        events: { include: { actor: { select: { fullName: true } } }, orderBy: { createdAt: 'asc' } },
      },
    });
  },

  count(where: Prisma.AssetWhereInput) {
    return prisma.asset.count({ where });
  },

  groupByStatus() {
    return prisma.asset.groupBy({ by: ['status'], _count: { _all: true } });
  },

  findNearingWarrantyExpiry(withinDays: number) {
    const now = new Date();
    const future = new Date(now.getTime() + withinDays * 24 * 60 * 60 * 1000);
    return prisma.asset.findMany({ where: { warrantyExpiry: { gte: now, lte: future } } });
  },
};

export const assetAssignmentRepository = {
  create(data: Prisma.AssetAssignmentCreateInput) {
    return prisma.assetAssignment.create({ data });
  },

  update(id: string, data: Prisma.AssetAssignmentUpdateInput) {
    return prisma.assetAssignment.update({ where: { id }, data });
  },

  findActiveByAssetId(assetId: string) {
    return prisma.assetAssignment.findFirst({ where: { assetId, isActive: true } });
  },

  findManyActiveForEmployee(employeeId: string) {
    return prisma.assetAssignment.findMany({ where: { employeeId, isActive: true }, include: { asset: true } });
  },

  findManyActive() {
    return prisma.assetAssignment.findMany({
      where: { isActive: true },
      include: { asset: true, employee: { select: { fullName: true, employeeCode: true, department: true } } },
    });
  },

  findLatestForAsset(assetId: string, isActive: boolean) {
    return prisma.assetAssignment.findFirst({
      where: { assetId, isActive },
      include: { asset: true, employee: true },
      orderBy: { createdAt: 'desc' },
    });
  },
};

export const maintenanceRecordRepository = {
  create(data: Prisma.MaintenanceRecordCreateInput) {
    return prisma.maintenanceRecord.create({ data });
  },
};

export const assetEventRepository = {
  create(data: Prisma.AssetEventCreateInput) {
    return prisma.assetEvent.create({ data });
  },
};

export type { AssetStatus, AssetEventType };
