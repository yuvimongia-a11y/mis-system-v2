import { Prisma, ClaimStatus, ApprovalLevel } from '@prisma/client';
import prisma from '../config/prisma';

const claimDetailArgs = {
  include: {
    employee: { select: { id: true, fullName: true, email: true, employeeCode: true, departmentId: true } },
    l1Approver: { select: { id: true, fullName: true, email: true } },
    l2Approver: { select: { id: true, fullName: true, email: true } },
    lineItems: { include: { category: true, attachments: true } },
    approvalActions: {
      include: { actor: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'asc' },
    },
  },
} satisfies Prisma.ExpenseClaimDefaultArgs;

const claimListArgs = {
  include: {
    employee: { select: { id: true, fullName: true, employeeCode: true, departmentId: true } },
    lineItems: { include: { category: true } },
  },
} satisfies Prisma.ExpenseClaimDefaultArgs;

export interface ClaimListFilters {
  employeeId?: string;
  status?: ClaimStatus;
  from?: string;
  to?: string;
  categoryId?: string;
  search?: string;
}

export interface OrgWideClaimFilters extends ClaimListFilters {
  approverId?: string;
  departmentId?: string;
  minAmount?: number;
  maxAmount?: number;
}

function buildDateFilter(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined;
  const filter: Prisma.DateTimeFilter = {};
  if (from) filter.gte = new Date(from);
  if (to) filter.lte = new Date(to);
  return filter;
}

export const expenseClaimRepository = {
  create(data: Prisma.ExpenseClaimCreateInput) {
    return prisma.expenseClaim.create({ data, ...claimDetailArgs });
  },

  findById(id: string) {
    return prisma.expenseClaim.findUnique({ where: { id }, ...claimDetailArgs });
  },

  findRawById(id: string) {
    return prisma.expenseClaim.findUnique({ where: { id } });
  },

  update(id: string, data: Prisma.ExpenseClaimUpdateInput) {
    return prisma.expenseClaim.update({ where: { id }, data });
  },

  async findManyForEmployee(filters: ClaimListFilters, skip: number, take: number) {
    const dateFilter = buildDateFilter(filters.from, filters.to);
    const where: Prisma.ExpenseClaimWhereInput = {
      employeeId: filters.employeeId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(dateFilter ? { createdAt: dateFilter } : {}),
      ...(filters.categoryId ? { lineItems: { some: { categoryId: filters.categoryId } } } : {}),
      ...(filters.search ? { claimNumber: { contains: filters.search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.expenseClaim.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, ...claimListArgs }),
      prisma.expenseClaim.count({ where }),
    ]);
    return { items, total };
  },

  async findManyOrgWide(filters: OrgWideClaimFilters, skip: number, take: number) {
    const dateFilter = buildDateFilter(filters.from, filters.to);
    const amountFilter: Prisma.DecimalFilter | undefined =
      filters.minAmount !== undefined || filters.maxAmount !== undefined
        ? {
            ...(filters.minAmount !== undefined ? { gte: filters.minAmount } : {}),
            ...(filters.maxAmount !== undefined ? { lte: filters.maxAmount } : {}),
          }
        : undefined;

    const where: Prisma.ExpenseClaimWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.approverId
        ? { OR: [{ l1ApproverId: filters.approverId }, { l2ApproverId: filters.approverId }] }
        : {}),
      ...(filters.departmentId ? { employee: { departmentId: filters.departmentId } } : {}),
      ...(dateFilter ? { createdAt: dateFilter } : {}),
      ...(amountFilter ? { totalAmount: amountFilter } : {}),
      ...(filters.search ? { claimNumber: { contains: filters.search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.expenseClaim.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, ...claimListArgs }),
      prisma.expenseClaim.count({ where }),
    ]);
    return { items, total };
  },

  async findManyPendingForApprover(approverId: string, level: ApprovalLevel, skip: number, take: number) {
    const status: ClaimStatus = level === 'L1' ? 'PENDING_L1' : 'PENDING_L2';
    const where: Prisma.ExpenseClaimWhereInput =
      level === 'L1' ? { status, l1ApproverId: approverId } : { status, l2ApproverId: approverId };

    const [items, total] = await Promise.all([
      prisma.expenseClaim.findMany({ where, skip, take, orderBy: { submittedAt: 'asc' }, ...claimListArgs }),
      prisma.expenseClaim.count({ where }),
    ]);
    return { items, total };
  },

  findManyForReport(where: Prisma.ExpenseClaimWhereInput) {
    return prisma.expenseClaim.findMany({
      where,
      include: { employee: { include: { department: true } } },
    });
  },

  count(where: Prisma.ExpenseClaimWhereInput) {
    return prisma.expenseClaim.count({ where });
  },

  groupByStatus(where: Prisma.ExpenseClaimWhereInput) {
    return prisma.expenseClaim.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
      _sum: { totalAmount: true },
    });
  },

  aggregateReimbursed(where: Prisma.ExpenseClaimWhereInput) {
    return prisma.expenseClaim.aggregate({ where, _sum: { totalAmount: true } });
  },

  findManyForTurnaround(where: Prisma.ExpenseClaimWhereInput) {
    return prisma.expenseClaim.findMany({
      where,
      select: { submittedAt: true, l1ActedAt: true, l2ActedAt: true },
    });
  },
};

export const expenseLineItemRepository = {
  deleteAllForClaim(claimId: string) {
    return prisma.expenseLineItem.deleteMany({ where: { claimId } });
  },

  createMany(
    claimId: string,
    items: Array<{ categoryId: string; amount: number; dateIncurred: Date; description: string }>
  ) {
    return prisma.expenseLineItem.createMany({
      data: items.map((item) => ({
        claimId,
        categoryId: item.categoryId,
        amount: item.amount,
        dateIncurred: item.dateIncurred,
        description: item.description,
      })),
    });
  },

  findById(id: string) {
    return prisma.expenseLineItem.findUnique({ where: { id } });
  },

  findByClaimIdWithAttachments(claimId: string) {
    return prisma.expenseLineItem.findMany({ where: { claimId }, include: { attachments: true } });
  },

  groupSpendByCategory(where: Prisma.ExpenseLineItemWhereInput) {
    return prisma.expenseLineItem.groupBy({
      by: ['categoryId'],
      where,
      _sum: { amount: true },
      _count: { _all: true },
    });
  },
};

export const attachmentRepository = {
  create(data: Prisma.AttachmentCreateInput) {
    return prisma.attachment.create({ data });
  },
};

export const approvalActionRepository = {
  create(data: Prisma.ApprovalActionCreateInput) {
    return prisma.approvalAction.create({ data });
  },
};
