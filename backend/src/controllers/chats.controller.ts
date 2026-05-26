import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';

// GET /api/chats — get my chats
export const getMyChats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;

    const chats = await prisma.chat.findMany({
      where: { OR: [{ clientId: userId }, { freelancerId: userId }] },
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { id: true, title: true, status: true } },
        client: { select: { id: true, name: true, avatar: true } },
        freelancer: { select: { id: true, name: true, avatar: true } },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: { content: true, createdAt: true, senderId: true },
        },
        _count: { select: { messages: { where: { isRead: false, senderId: { not: userId } } } } },
      },
    });

    res.json(chats);
  } catch (err) {
    next(err);
  }
};

// GET /api/chats/:chatId/messages
export const getChatMessages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { chatId } = req.params;
    const userId = (req as any).user.userId;
    const { page = '1', limit = '50' } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return res.status(404).json({ error: 'Чат не знайдено' });
    if (chat.clientId !== userId && chat.freelancerId !== userId) {
      return res.status(403).json({ error: 'Доступ заборонено' });
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { chatId },
        orderBy: { createdAt: 'desc' },
        skip, take,
        include: { sender: { select: { id: true, name: true, avatar: true } } },
      }),
      prisma.message.count({ where: { chatId } }),
    ]);

    // Mark as read
    await prisma.message.updateMany({
      where: { chatId, senderId: { not: userId }, isRead: false },
      data: { isRead: true },
    });

    res.json({ messages: messages.reverse(), total });
  } catch (err) {
    next(err);
  }
};

// POST /api/chats/:chatId/messages — REST fallback (Socket.io is primary)
export const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { chatId } = req.params;
    const senderId = (req as any).user.userId;
    const { content } = req.body;

    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return res.status(404).json({ error: 'Чат не знайдено' });
    if (chat.clientId !== senderId && chat.freelancerId !== senderId) {
      return res.status(403).json({ error: 'Доступ заборонено' });
    }

    const message = await prisma.message.create({
      data: { chatId, senderId, content },
      include: { sender: { select: { id: true, name: true, avatar: true } } },
    });

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
};
