import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';

export const notificationController = {
  async list(req: Request, res: Response): Promise<void> {
    const unreadOnly = req.query.unreadOnly === 'true';
    const notifications = await notificationService.listForUser(req.user!.sub, unreadOnly);
    res.json({ success: true, data: notifications });
  },

  async markRead(req: Request, res: Response): Promise<void> {
    await notificationService.markRead(req.user!.sub, req.params.id);
    res.json({ success: true });
  },

  async markAllRead(req: Request, res: Response): Promise<void> {
    await notificationService.markAllRead(req.user!.sub);
    res.json({ success: true });
  },
};
