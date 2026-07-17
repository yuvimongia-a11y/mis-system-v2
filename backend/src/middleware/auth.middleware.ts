import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AppRole } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';


export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or invalid Authorization header');
  }
  const token = header.slice('Bearer '.length);
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}

/** Restrict route to users holding at least one of the given roles */
export function authorize(...allowedRoles: AppRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw ApiError.unauthorized();
    const hasRole = req.user.roles.some((role) => allowedRoles.indexOf(role) !== -1);
    if (!hasRole) {
      throw ApiError.forbidden(`Access denied. Requires one of roles: ${allowedRoles.join(', ')}`);
    }
    next();
  };
}
