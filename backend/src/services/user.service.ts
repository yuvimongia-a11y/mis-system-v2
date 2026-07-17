import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { userRepository, departmentRepository } from '../repositories/user.repository';
import { UpdateUserDto, UserListQuery } from '../dto/user.dto';
import { parsePagination, toSkipTake, buildPaginatedResult } from '../utils/pagination';

export const userService = {
  async list(query: UserListQuery) {
    const pagination = parsePagination(query);
    const { skip, take } = toSkipTake(pagination);
    const { items, total } = await userRepository.findMany(
      {
        search: query.search,
        role: query.role as Role | undefined,
        departmentId: query.departmentId,
      },
      skip,
      take
    );
    const safeItems = items.map(({ passwordHash: _passwordHash, ...rest }) => rest);
    return buildPaginatedResult(safeItems, total, pagination);
  },

  async getById(id: string) {
    const user = await userRepository.findByIdWithRelations(id);
    if (!user) throw ApiError.notFound('User not found');
    const { passwordHash: _passwordHash, ...safe } = user;
    return safe;
  },

  async update(id: string, data: UpdateUserDto) {
    const user = await userRepository.update(id, {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(data.roles !== undefined ? { roles: data.roles as Role[] } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.departmentId !== undefined
        ? data.departmentId === null
          ? { department: { disconnect: true } }
          : { department: { connect: { id: data.departmentId } } }
        : {}),
      ...(data.l1ApproverId !== undefined
        ? data.l1ApproverId === null
          ? { l1Approver: { disconnect: true } }
          : { l1Approver: { connect: { id: data.l1ApproverId } } }
        : {}),
      ...(data.l2ApproverId !== undefined
        ? data.l2ApproverId === null
          ? { l2Approver: { disconnect: true } }
          : { l2Approver: { connect: { id: data.l2ApproverId } } }
        : {}),
    });
    const { passwordHash: _passwordHash, ...safe } = user;
    return safe;
  },

  async resetPassword(id: string, newPassword: string): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userRepository.updatePassword(id, passwordHash);
  },

  async deactivate(id: string): Promise<void> {
    await userRepository.deactivate(id);
  },

  listDepartments() {
    return departmentRepository.findAll();
  },

  createDepartment(name: string) {
    return departmentRepository.create(name);
  },
};
