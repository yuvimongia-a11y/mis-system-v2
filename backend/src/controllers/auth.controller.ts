import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { auditService } from '../services/audit.service';
import { LoginDto, RegisterDto, RefreshDto } from '../dto/auth.dto';

export const authController = {
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body as LoginDto;
    const result = await authService.login(email, password);
    await auditService.log({
      userId: result.user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: result.user.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: result });
  },

  async register(req: Request, res: Response): Promise<void> {
    const user = await authService.registerUser(req.body as RegisterDto);
    res.status(201).json({ success: true, data: user });
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body as RefreshDto;
    const result = await authService.refresh(refreshToken);
    res.json({ success: true, data: result });
  },

  async logout(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body as RefreshDto;
    await authService.logout(refreshToken);
    res.json({ success: true, message: 'Logged out' });
  },

  me(req: Request, res: Response): void {
    res.json({ success: true, data: req.user });
  },
};
