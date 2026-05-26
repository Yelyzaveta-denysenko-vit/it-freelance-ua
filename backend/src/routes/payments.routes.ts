import { Router } from 'express';
import { createPayment, paymentCallback, releasePayment, getPayment } from '../controllers/payments.controller';
import { authenticate } from '../middleware/auth.middleware';

export const paymentsRouter = Router();
paymentsRouter.post('/create', authenticate, createPayment);
paymentsRouter.post('/callback', paymentCallback); // LiqPay webhook — no auth
paymentsRouter.post('/:orderId/release', authenticate, releasePayment);
paymentsRouter.get('/:orderId', authenticate, getPayment);
