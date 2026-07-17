import { Prisma, ApprovalLevel } from '@prisma/client';
import prisma from '../config/prisma';

export const expenseCategoryRepository = {
  findAll() {
    return prisma.expenseCategory.findMany({ orderBy: { name: 'asc' } });
  },

  findById(id: string) {
    return prisma.expenseCategory.findUnique({ where: { id } });
  },

  create(data: Prisma.ExpenseCategoryCreateInput) {
    return prisma.expenseCategory.create({ data });
  },

  update(id: string, data: Prisma.ExpenseCategoryUpdateInput) {
    return prisma.expenseCategory.update({ where: { id }, data });
  },
};

export const slaConfigRepository = {
  findAll() {
    return prisma.slaConfig.findMany();
  },

  findByLevel(level: ApprovalLevel) {
    return prisma.slaConfig.findUnique({ where: { level } });
  },

  upsert(level: ApprovalLevel, daysToAct: number, escalationDays: number, escalateToUserId?: string) {
    return prisma.slaConfig.upsert({
      where: { level },
      update: { daysToAct, escalationDays, escalateToUserId },
      create: { level, daysToAct, escalationDays, escalateToUserId },
    });
  },
};
