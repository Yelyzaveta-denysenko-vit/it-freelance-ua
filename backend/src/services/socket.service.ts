import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma.service';

interface AuthSocket extends Socket {
  userId?: string;
}

export const setupSocketHandlers = (io: Server) => {
  // Authentication middleware
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Unauthorized'));

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      socket.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    const userId = socket.userId!;
    console.log(`User connected: ${userId}`);

    // Join user's personal room for notifications
    socket.join(`user:${userId}`);

    // Join chat room
    socket.on('join_chat', async (chatId: string) => {
      try {
        const chat = await prisma.chat.findUnique({ where: { id: chatId } });
        if (!chat) return;
        if (chat.clientId !== userId && chat.freelancerId !== userId) return;

        socket.join(`chat:${chatId}`);
        socket.emit('chat_joined', { chatId });
      } catch (err) {
        console.error('join_chat error:', err);
      }
    });

    // Send message
    socket.on('send_message', async (data: { chatId: string; content: string }) => {
      try {
        const { chatId, content } = data;
        if (!content?.trim()) return;

        const chat = await prisma.chat.findUnique({ where: { id: chatId } });
        if (!chat) return;
        if (chat.clientId !== userId && chat.freelancerId !== userId) return;

        const message = await prisma.message.create({
          data: { chatId, senderId: userId, content: content.trim() },
          include: { sender: { select: { id: true, name: true, avatar: true } } },
        });

        // Emit to all in the chat room
        io.to(`chat:${chatId}`).emit('new_message', message);

        // Notify recipient
        const recipientId = chat.clientId === userId ? chat.freelancerId : chat.clientId;
        io.to(`user:${recipientId}`).emit('notification', {
          type: 'new_message',
          title: 'Нове повідомлення',
          body: `${message.sender.name}: ${content.substring(0, 50)}...`,
          data: { chatId },
        });
      } catch (err) {
        console.error('send_message error:', err);
        socket.emit('message_error', { error: 'Не вдалося надіслати повідомлення' });
      }
    });

    // Typing indicator
    socket.on('typing', (chatId: string) => {
      socket.to(`chat:${chatId}`).emit('user_typing', { userId, chatId });
    });

    socket.on('stop_typing', (chatId: string) => {
      socket.to(`chat:${chatId}`).emit('user_stop_typing', { userId, chatId });
    });

    // Leave chat
    socket.on('leave_chat', (chatId: string) => {
      socket.leave(`chat:${chatId}`);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId}`);
    });
  });
};
