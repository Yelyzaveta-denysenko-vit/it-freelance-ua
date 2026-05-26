import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';
import { ApplicationStatus, OrderStatus, Role } from '@prisma/client';
import { createNotification } from '../services/notification.service';

// POST /api/applications
export const createApplication = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId, bidAmount, coverLetter, deadline } = req.body;
    const freelancerId = (req as any).user.userId;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (order.status !== OrderStatus.OPEN) {
      return res.status(400).json({ error: 'Замовлення не приймає заявок' });
    }
    if (order.clientId === freelancerId) {
      return res.status(400).json({ error: 'Не можна подавати заявку на власне замовлення' });
    }

    const existing = await prisma.application.findUnique({
      where: { orderId_freelancerId: { orderId, freelancerId } },
    });
    if (existing) return res.status(409).json({ error: 'Ви вже подали заявку на це замовлення' });

    const application = await prisma.application.create({
      data: {
        orderId, freelancerId,
        bidAmount: parseFloat(bidAmount),
        coverLetter,
        deadline: new Date(deadline),
      },
      include: {
        freelancer: {
          select: { id: true, name: true, avatar: true,
            freelancerProfile: { select: { rating: true, isVerified: true, hourlyRate: true } } }
        },
      },
    });

    // Notify client
    await createNotification(order.clientId, 'new_application',
      'Нова заявка на замовлення',
      `Фрілансер подав заявку на ваше замовлення "${order.title}"`,
      { orderId, applicationId: application.id }
    );

    res.status(201).json(application);
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/order/:orderId
export const getOrderApplications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const userId = (req as any).user.userId;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (order.clientId !== userId) return res.status(403).json({ error: 'Доступ заборонено' });

    const applications = await prisma.application.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
      include: {
        freelancer: {
          select: { id: true, name: true, avatar: true,
            freelancerProfile: {
              select: { rating: true, isVerified: true, hourlyRate: true, bio: true,
                skills: { include: { skill: true } } }
            }
          }
        },
      },
    });

    res.json(applications);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/applications/:id/accept
export const acceptApplication = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const application = await prisma.application.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!application) return res.status(404).json({ error: 'Заявку не знайдено' });
    if (application.order.clientId !== userId) return res.status(403).json({ error: 'Доступ заборонено' });

    // Accept this, reject others
    await prisma.$transaction([
      prisma.application.update({
        where: { id },
        data: { status: ApplicationStatus.ACCEPTED },
      }),
      prisma.application.updateMany({
        where: { orderId: application.orderId, id: { not: id } },
        data: { status: ApplicationStatus.REJECTED },
      }),
      prisma.order.update({
        where: { id: application.orderId },
        data: { status: OrderStatus.IN_PROGRESS },
      }),
      prisma.chat.create({
        data: {
          orderId: application.orderId,
          clientId: userId,
          freelancerId: application.freelancerId,
        },
      }),
    ]);

    // Notify freelancer
    await createNotification(
      application.freelancerId, 'application_accepted',
      'Вашу заявку прийнято!',
      `Замовник прийняв вашу заявку на "${application.order.title}"`,
      { orderId: application.orderId }
    );

    res.json({ message: 'Заявку прийнято, замовлення в роботі' });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/my — freelancer's own applications
export const getMyApplications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const freelancerId = (req as any).user.userId;
    const applications = await prisma.application.findMany({
      where: { freelancerId },
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          include: {
            client: { select: { id: true, name: true, avatar: true } },
            skills: { include: { skill: true } },
          },
        },
      },
    });
    res.json(applications);
  } catch (err) {
    next(err);
  }
};
