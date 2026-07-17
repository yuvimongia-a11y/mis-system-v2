import nodemailer, { Transporter } from 'nodemailer';
import { notificationRepository } from '../repositories/notification.repository';
import { env } from '../config/env';
import { logger } from '../config/logger';

let transporter: Transporter | null = null;
if (env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

export interface NotifyParams {
  userId: string;
  title: string;
  message: string;
  email?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

export const notificationService = {
  async notify(params: NotifyParams): Promise<void> {
    await notificationRepository.create({
      user: { connect: { id: params.userId } },
      channel: 'IN_APP',
      title: params.title,
      message: params.message,
      status: 'SENT',
      relatedEntityType: params.relatedEntityType,
      relatedEntityId: params.relatedEntityId,
    });

    if (params.email) {
      const record = await notificationRepository.create({
        user: { connect: { id: params.userId } },
        channel: 'EMAIL',
        title: params.title,
        message: params.message,
        status: 'PENDING',
        relatedEntityType: params.relatedEntityType,
        relatedEntityId: params.relatedEntityId,
      });

      try {
        if (transporter) {
          await transporter.sendMail({
            from: env.SMTP_FROM,
            to: params.email,
            subject: params.title,
            text: params.message,
          });
        }
        await notificationRepository.update(record.id, { status: 'SENT' });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown email error';
        logger.error(`Email notification failed: ${message}`);
        await notificationRepository.update(record.id, { status: 'FAILED' });
      }
    }
  },

  listForUser(userId: string, unreadOnly: boolean) {
    return notificationRepository.findForUser(userId, unreadOnly);
  },

  async markRead(userId: string, notificationId: string): Promise<void> {
    await notificationRepository.markRead(userId, notificationId);
  },

  async markAllRead(userId: string): Promise<void> {
    await notificationRepository.markAllRead(userId);
  },
};
