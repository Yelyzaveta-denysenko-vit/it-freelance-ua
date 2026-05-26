import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../services/prisma.service';
import { PaymentStatus, OrderStatus } from '@prisma/client';
import { createNotification } from '../services/notification.service';

const LIQPAY_PUBLIC_KEY = process.env.LIQPAY_PUBLIC_KEY || '';
const LIQPAY_PRIVATE_KEY = process.env.LIQPAY_PRIVATE_KEY || '';

// Generate LiqPay signature
const getLiqPaySignature = (data: string): string => {
  return crypto
    .createHash('sha1')
    .update(LIQPAY_PRIVATE_KEY + data + LIQPAY_PRIVATE_KEY)
    .digest('base64');
};

// Encode data to base64
const encodeData = (obj: Record<string, any>): string =>
  Buffer.from(JSON.stringify(obj)).toString('base64');

// POST /api/payments/create — initiate escrow payment
export const createPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.body;
    const clientId = (req as any).user.userId;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });

    if (!order) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (order.clientId !== clientId) return res.status(403).json({ error: 'Доступ заборонено' });
    if (order.payment) return res.status(400).json({ error: 'Оплата вже створена' });

    const liqpayOrderId = `ITF-${orderId}-${Date.now()}`;
    const amount = order.budget.toNumber();

    // LiqPay data payload
    const liqpayData = {
      public_key: LIQPAY_PUBLIC_KEY,
      version: '3',
      action: 'hold', // escrow: hold funds
      amount: amount.toString(),
      currency: 'UAH',
      description: `Оплата замовлення: ${order.title}`,
      order_id: liqpayOrderId,
      result_url: `${process.env.CLIENT_URL}/orders/${orderId}`,
      server_url: `${process.env.LIQPAY_CALLBACK_URL}`,
      language: 'uk',
    };

    const encodedData = encodeData(liqpayData);
    const signature = getLiqPaySignature(encodedData);

    // Save payment record
    await prisma.payment.create({
      data: {
        orderId,
        amount,
        liqpayOrderId,
        status: PaymentStatus.PENDING,
        liqpayData,
      },
    });

    res.json({
      data: encodedData,
      signature,
      liqpayUrl: 'https://www.liqpay.ua/api/3/checkout',
      amount,
      orderId: liqpayOrderId,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/callback — LiqPay webhook
export const paymentCallback = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, signature } = req.body;

    // Verify signature
    const expectedSig = getLiqPaySignature(data);
    if (signature !== expectedSig) {
      return res.status(400).json({ error: 'Невалідний підпис' });
    }

    const decoded = JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));
    const { order_id: liqpayOrderId, status, action } = decoded;

    const payment = await prisma.payment.findUnique({ where: { liqpayOrderId } });
    if (!payment) return res.status(404).json({ error: 'Платіж не знайдено' });

    // Update payment status based on LiqPay status
    let newStatus: PaymentStatus = PaymentStatus.PENDING;
    if (status === 'holded') newStatus = PaymentStatus.HELD;
    else if (status === 'success' || status === 'sandbox') newStatus = PaymentStatus.RELEASED;
    else if (status === 'reversed') newStatus = PaymentStatus.REFUNDED;
    else if (status === 'error' || status === 'failure') newStatus = PaymentStatus.FAILED;

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: newStatus, liqpayData: decoded },
    });

    // If payment held — notify client
    if (newStatus === PaymentStatus.HELD) {
      const order = await prisma.order.findUnique({
        where: { id: payment.orderId },
        include: { client: true },
      });
      if (order) {
        await createNotification(order.clientId, 'payment_held',
          'Кошти заблоковано',
          `Кошти для замовлення "${order.title}" успішно заблоковано в ескроу`,
          { orderId: order.id }
        );
      }
    }

    res.json({ message: 'OK' });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:orderId/release — client confirms work done
export const releasePayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const clientId = (req as any).user.userId;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true, applications: { where: { status: 'ACCEPTED' } } },
    });

    if (!order) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (order.clientId !== clientId) return res.status(403).json({ error: 'Доступ заборонено' });
    if (!order.payment || order.payment.status !== PaymentStatus.HELD) {
      return res.status(400).json({ error: 'Платіж не в стані очікування' });
    }

    // In production: call LiqPay API to capture held payment
    // For MVP: simulate release
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: order.payment.id },
        data: { status: PaymentStatus.RELEASED },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.COMPLETED },
      }),
    ]);

    // Notify freelancer
    const acceptedApp = order.applications[0];
    if (acceptedApp) {
      await createNotification(
        acceptedApp.freelancerId, 'payment_released',
        'Кошти отримано!',
        `Замовник підтвердив виконання роботи та звільнив кошти`,
        { orderId }
      );
    }

    res.json({ message: 'Оплату звільнено, замовлення завершено' });
  } catch (err) {
    next(err);
  }
};

// GET /api/payments/:orderId
export const getPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (!payment) return res.status(404).json({ error: 'Платіж не знайдено' });
    res.json(payment);
  } catch (err) {
    next(err);
  }
};
