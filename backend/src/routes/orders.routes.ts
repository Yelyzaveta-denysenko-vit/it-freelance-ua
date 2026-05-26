import { Router } from 'express';
import { getOrders, getOrder, createOrder, updateOrder, deleteOrder, getMyOrders } from '../controllers/orders.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

export const ordersRouter = Router();
ordersRouter.get('/', getOrders);
ordersRouter.get('/my', authenticate, getMyOrders);
ordersRouter.get('/:id', getOrder);
ordersRouter.post('/', authenticate, requireRole('CLIENT'), createOrder);
ordersRouter.patch('/:id', authenticate, updateOrder);
ordersRouter.delete('/:id', authenticate, deleteOrder);
