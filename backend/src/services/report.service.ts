import { Prisma } from '@prisma/client';
import { expenseClaimRepository, expenseLineItemRepository } from '../repositories/expenseClaim.repository';
import { expenseCategoryRepository } from '../repositories/expenseCategory.repository';
import { assetRepository } from '../repositories/asset.repository';
import { assetAssignmentRepository } from '../repositories/asset.repository';

function buildClaimDateWhere(from?: string, to?: string, departmentId?: string): Prisma.ExpenseClaimWhereInput {
  const where: Prisma.ExpenseClaimWhereInput = {};
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }
  if (departmentId) {
    where.employee = { departmentId };
  }
  return where;
}

export const reportService = {
  // FR-4.1 - claims summary dashboard
  async claimsSummary(from?: string, to?: string, departmentId?: string) {
    const where = buildClaimDateWhere(from, to, departmentId);

    const [total, byStatus, reimbursedAgg] = await Promise.all([
      expenseClaimRepository.count(where),
      expenseClaimRepository.groupByStatus(where),
      expenseClaimRepository.aggregateReimbursed({ ...where, status: 'REIMBURSED' }),
    ]);

    return {
      totalClaims: total,
      byStatus: byStatus.map((b) => ({
        status: b.status,
        count: b._count._all,
        totalAmount: b._sum.totalAmount ? Number(b._sum.totalAmount) : 0,
      })),
      totalReimbursedAmount: reimbursedAgg._sum.totalAmount ? Number(reimbursedAgg._sum.totalAmount) : 0,
    };
  },

  // FR-4.2 - average approval turnaround at L1 and L2
  async approvalTurnaround(from?: string, to?: string) {
    const where: Prisma.ExpenseClaimWhereInput = {
      ...buildClaimDateWhere(from, to),
      submittedAt: { not: null },
    };

    const claims = await expenseClaimRepository.findManyForTurnaround(where);

    let l1TotalHours = 0;
    let l1Count = 0;
    let l2TotalHours = 0;
    let l2Count = 0;

    for (const c of claims) {
      if (c.submittedAt && c.l1ActedAt) {
        l1TotalHours += (c.l1ActedAt.getTime() - c.submittedAt.getTime()) / (1000 * 60 * 60);
        l1Count += 1;
      }
      if (c.l1ActedAt && c.l2ActedAt) {
        l2TotalHours += (c.l2ActedAt.getTime() - c.l1ActedAt.getTime()) / (1000 * 60 * 60);
        l2Count += 1;
      }
    }

    return {
      avgL1TurnaroundHours: l1Count > 0 ? Number((l1TotalHours / l1Count).toFixed(2)) : null,
      avgL2TurnaroundHours: l2Count > 0 ? Number((l2TotalHours / l2Count).toFixed(2)) : null,
      sampleSizeL1: l1Count,
      sampleSizeL2: l2Count,
    };
  },

  // FR-4.3 - spend by category, department, employee
  async spendBreakdown(from?: string, to?: string) {
    const lineItemWhere: Prisma.ExpenseLineItemWhereInput = {};
    if (from || to) {
      lineItemWhere.dateIncurred = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    }

    const [byCategoryRaw, categories, claims] = await Promise.all([
      expenseLineItemRepository.groupSpendByCategory(lineItemWhere),
      expenseCategoryRepository.findAll(),
      expenseClaimRepository.findManyForReport(buildClaimDateWhere(from, to)),
    ]);

    const byCategory = byCategoryRaw.map((b) => {
      const category = categories.find((c) => c.id === b.categoryId);
      return {
        category: category ? category.name : 'Unknown',
        totalAmount: b._sum.amount ? Number(b._sum.amount) : 0,
        count: b._count._all,
      };
    });

    const byDepartment: Record<string, number> = {};
    const byEmployee: Record<string, { name: string; total: number }> = {};

    for (const claim of claims) {
      const deptName = claim.employee.department?.name ?? 'Unassigned';
      byDepartment[deptName] = (byDepartment[deptName] ?? 0) + Number(claim.totalAmount);

      const key = claim.employee.id;
      const existing = byEmployee[key];
      if (existing) {
        existing.total += Number(claim.totalAmount);
      } else {
        byEmployee[key] = { name: claim.employee.fullName, total: Number(claim.totalAmount) };
      }
    }

    return {
      byCategory,
      byDepartment: Object.entries(byDepartment).map(([department, totalAmount]) => ({ department, totalAmount })),
      byEmployee: Object.values(byEmployee),
    };
  },

  // FR-4.4 - asset utilization report
  async assetUtilization() {
    const [total, byStatus, nearingWarranty] = await Promise.all([
      assetRepository.count({}),
      assetRepository.groupByStatus(),
      assetRepository.findNearingWarrantyExpiry(60),
    ]);

    return {
      totalAssets: total,
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
      assetsNearingWarrantyExpiry: nearingWarranty,
    };
  },

  // FR-4.5 - asset-per-employee audit report
  assetPerEmployee() {
    return assetAssignmentRepository.findManyActive();
  },
};
