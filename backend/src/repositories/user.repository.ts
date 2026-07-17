import { Prisma, Role } from '@prisma/client';
import prisma from '../config/prisma';

export interface UserListFilters {
  search?: string;
  role?: Role;
  departmentId?: string;
}

const userWithRelations = {
  include: {
    department: true,
    l1Approver: { select: { id: true, fullName: true, email: true } },
    l2Approver: { select: { id: true, fullName: true, email: true } },
  },
} satisfies Prisma.UserDefaultArgs;

export const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findByEmployeeCode(employeeCode: string) {
    return prisma.user.findUnique({ where: { employeeCode } });
  },

  findByEmailOrEmployeeCode(email: string, employeeCode: string) {
    return prisma.user.findFirst({ where: { OR: [{ email }, { employeeCode }] } });
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  findByIdWithRelations(id: string) {
    return prisma.user.findUnique({ where: { id }, ...userWithRelations });
  },

  async findMany(filters: UserListFilters, skip: number, take: number) {
    const where: Prisma.UserWhereInput = {
      ...(filters.role ? { roles: { has: filters.role } } : {}),
      ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
      ...(filters.search
        ? {
            OR: [
              { fullName: { contains: filters.search, mode: 'insensitive' } },
              { email: { contains: filters.search, mode: 'insensitive' } },
              { employeeCode: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, ...userWithRelations }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },

  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({ where: { id }, data: { passwordHash } });
  },

  deactivate(id: string) {
    return prisma.user.update({ where: { id }, data: { isActive: false } });
  },
};

export const departmentRepository = {
  findAll() {
    return prisma.department.findMany({ orderBy: { name: 'asc' } });
  },

  create(name: string) {
    return prisma.department.create({ data: { name } });
  },
};

export const refreshTokenRepository = {
  create(userId: string, token: string, expiresAt: Date) {
    return prisma.refreshToken.create({ data: { userId, token, expiresAt } });
  },

  findByToken(token: string) {
    return prisma.refreshToken.findUnique({ where: { token } });
  },

  revoke(token: string) {
    return prisma.refreshToken.updateMany({ where: { token }, data: { revoked: true } });
  },
};
