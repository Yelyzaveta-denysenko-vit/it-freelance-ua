import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma.service';
import { authenticate } from '../middleware/auth.middleware';

export const notificationsRouter = Router();

// GET /api/notifications
notificationsRouter.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Помилка отримання сповіщень' });
  }
});

// PATCH /api/notifications/read-all
notificationsRouter.patch('/read-all', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Помилка оновлення сповіщень' });
  }
});
