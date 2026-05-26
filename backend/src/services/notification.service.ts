import { prisma } from './prisma.service';

export const createNotification = async (
  userId: string,
  type: string,
  title: string,
  body: string,
  data?: Record<string, any>
) => {
  try {
    const notification = await prisma.notification.create({
      data: { userId, type, title, body, data },
    });

    // Also emit via Socket.io if available (imported lazily to avoid circular dep)
    try {
      const { io } = await import('../index');
      io.to(`user:${userId}`).emit('notification', { id: notification.id, type, title, body, data });
    } catch { /* socket emit is best-effort */ }

    return notification;
  } catch (err) {
    console.error('createNotification error:', err);
  }
};
