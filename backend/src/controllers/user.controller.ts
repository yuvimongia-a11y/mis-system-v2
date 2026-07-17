import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { UpdateUserDto, ResetPasswordDto, CreateDepartmentDto, UserListQuery } from '../dto/user.dto';

export const userController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await userService.list(req.query as unknown as UserListQuery);
    res.json({ success: true, data: result });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const user = await userService.getById(req.params.id);
    res.json({ success: true, data: user });
  },

  async update(req: Request, res: Response): Promise<void> {
    const user = await userService.update(req.params.id, req.body as UpdateUserDto);
    res.json({ success: true, data: user });
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    const { newPassword } = req.body as ResetPasswordDto;
    await userService.resetPassword(req.params.id, newPassword);
    res.json({ success: true, message: 'Password reset' });
  },

  async deactivate(req: Request, res: Response): Promise<void> {
    await userService.deactivate(req.params.id);
    res.json({ success: true, message: 'User deactivated' });
  },

  async listDepartments(_req: Request, res: Response): Promise<void> {
    const departments = await userService.listDepartments();
    res.json({ success: true, data: departments });
  },

  async createDepartment(req: Request, res: Response): Promise<void> {
    const { name } = req.body as CreateDepartmentDto;
    const dept = await userService.createDepartment(name);
    res.status(201).json({ success: true, data: dept });
  },
};
