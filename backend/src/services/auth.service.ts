import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { signAccessToken, signRefreshToken, verifyRefreshToken, AppRole } from '../utils/jwt';
import { addDays } from '../utils/date';
import { userRepository, refreshTokenRepository } from '../repositories/user.repository';
import { RegisterDto } from '../dto/auth.dto';

export interface SafeUser {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  roles: Role[];
  isActive: boolean;
  departmentId: string | null;
  l1ApproverId: string | null;
  l2ApproverId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function toSafeUser(user: {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  roles: Role[];
  isActive: boolean;
  departmentId: string | null;
  l1ApproverId: string | null;
  l2ApproverId: string | null;
  createdAt: Date;
  updatedAt: Date;
  passwordHash: string;
}): SafeUser {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

export const authService = {
  async login(email: string, password: string) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) throw ApiError.unauthorized('Invalid credentials');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw ApiError.unauthorized('Invalid credentials');

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles: user.roles as AppRole[],
    });
    const refreshToken = signRefreshToken({ sub: user.id });

    await refreshTokenRepository.create(user.id, refreshToken, addDays(new Date(), 7));

    return { user: toSafeUser(user), accessToken, refreshToken };
  },

  async refresh(token: string) {
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    const stored = await refreshTokenRepository.findByToken(token);
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw ApiError.unauthorized('Refresh token expired or revoked');
    }

    const user = await userRepository.findById(payload.sub);
    if (!user || !user.isActive) throw ApiError.unauthorized('User not found or inactive');

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles: user.roles as AppRole[],
    });
    return { accessToken };
  },

  async logout(token: string): Promise<void> {
    await refreshTokenRepository.revoke(token);
  },

  async registerUser(data: RegisterDto): Promise<SafeUser> {
    const existing = await userRepository.findByEmailOrEmployeeCode(data.email, data.employeeCode);
    if (existing) throw ApiError.conflict('User with this email or employee code already exists');

    const passwordHash = await bcrypt.hash(data.password, 10);
    const roles: Role[] = data.roles && data.roles.length > 0 ? (data.roles as Role[]) : [Role.EMPLOYEE];

    const user = await userRepository.create({
      employeeCode: data.employeeCode,
      fullName: data.fullName,
      email: data.email,
      passwordHash,
      roles,
      ...(data.departmentId ? { department: { connect: { id: data.departmentId } } } : {}),
      ...(data.l1ApproverId ? { l1Approver: { connect: { id: data.l1ApproverId } } } : {}),
      ...(data.l2ApproverId ? { l2Approver: { connect: { id: data.l2ApproverId } } } : {}),
    });

    return toSafeUser(user);
  },
};
