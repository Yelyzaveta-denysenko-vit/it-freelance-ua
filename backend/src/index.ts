import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import { authRouter } from './routes/auth.routes';
import { usersRouter } from './routes/users.routes';
import { ordersRouter } from './routes/orders.routes';
import { applicationsRouter } from './routes/applications.routes';
import { paymentsRouter } from './routes/payments.routes';
import { chatsRouter } from './routes/chats.routes';
import { skillsRouter } from './routes/skills.routes';
import { notificationsRouter } from './routes/notifications.routes';
import { setupSocketHandlers } from './services/socket.service';
import { errorHandler } from './middleware/error.middleware';

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

// Socket.io
export const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Забагато запитів, спробуйте пізніше' },
});
app.use('/api/', limiter);

// Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/chats', chatsRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/notifications', notificationsRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io handlers
setupSocketHandlers(io);

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket.io ready`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

export default app;
