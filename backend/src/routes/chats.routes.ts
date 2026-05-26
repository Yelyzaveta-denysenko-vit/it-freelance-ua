import { Router } from 'express';
import { getMyChats, getChatMessages, sendMessage } from '../controllers/chats.controller';
import { authenticate } from '../middleware/auth.middleware';

export const chatsRouter = Router();
chatsRouter.get('/', authenticate, getMyChats);
chatsRouter.get('/:chatId/messages', authenticate, getChatMessages);
chatsRouter.post('/:chatId/messages', authenticate, sendMessage);

// skills.routes.ts
import { Router as SkillRouter } from 'express';
import { prisma } from '../services/prisma.service';

export const skillsRouter = SkillRouter();
skillsRouter.get('/', async (_req, res, next) => {
  try {
    const skills = await prisma.skill.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] });
    res.json(skills);
  } catch (err) { next(err); }
});
skillsRouter.get('/categories', async (_req, res, next) => {
  try {
    const skills = await prisma.skill.findMany({ select: { category: true }, distinct: ['category'] });
    res.json(skills.map(s => s.category));
  } catch (err) { next(err); }
});

// notifications.routes.ts
import { Router as NotiRouter } from 'express';
import { authenticate as auth } from '../middleware/auth.middleware';
import { prisma as db } from '../services/prisma.service';

export const notificationsRouter = NotiRouter();
notificationsRouter.get('/', auth, async (req, res, next) => {
  try {
    const userId = (req as any).user.userId;
    const notifications = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(notifications);
  } catch (err) { next(err); }
});
notificationsRouter.patch('/read-all', auth, async (req, res, next) => {
  try {
    const userId = (req as any).user.userId;
    await db.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
    res.json({ message: 'Всі сповіщення прочитано' });
  } catch (err) { next(err); }
});
