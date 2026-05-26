import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';
import { OrderStatus } from '@prisma/client';

// GET /api/orders — list with filters
export const getOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      skills, minBudget, maxBudget, status = 'OPEN',
      page = '1', limit = '20', search
    } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const where: any = { status: status as OrderStatus };

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }
    if (minBudget) where.budget = { ...where.budget, gte: parseFloat(minBudget as string) };
    if (maxBudget) where.budget = { ...where.budget, lte: parseFloat(maxBudget as string) };
    if (skills) {
      const skillArr = (skills as string).split(',');
      where.skills = { some: { skill: { name: { in: skillArr } } } };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where, skip, take,
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { id: true, name: true, avatar: true } },
          skills: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ orders, total, page: parseInt(page as string), pages: Math.ceil(total / take) });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
export const getOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        client: { select: { id: true, name: true, avatar: true, isVerified: true } },
        skills: { include: { skill: true } },
        applications: {
          include: {
            freelancer: {
              select: { id: true, name: true, avatar: true,
                freelancerProfile: { select: { rating: true, isVerified: true } } }
            }
          }
        },
        payment: true,
      },
    });
    if (!order) return res.status(404).json({ error: 'Замовлення не знайдено' });
    res.json(order);
  } catch (err) {
    next(err);
  }
};

// POST /api/orders
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, budget, isHourly, deadline, skillIds } = req.body;
    const clientId = (req as any).user.userId;

    const order = await prisma.order.create({
      data: {
        title, description,
        budget: parseFloat(budget),
        isHourly: isHourly || false,
        deadline: new Date(deadline),
        clientId,
        skills: skillIds?.length
          ? { create: skillIds.map((id: string) => ({ skillId: id })) }
          : undefined,
      },
      include: {
        skills: { include: { skill: true } },
        client: { select: { id: true, name: true, avatar: true } },
      },
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id
export const updateOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (existing.clientId !== userId) return res.status(403).json({ error: 'Доступ заборонено' });

    const { title, description, budget, deadline, status } = req.body;

    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(budget && { budget: parseFloat(budget) }),
        ...(deadline && { deadline: new Date(deadline) }),
        ...(status && { status: status as OrderStatus }),
      },
      include: { skills: { include: { skill: true } } },
    });

    res.json(order);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/orders/:id
export const deleteOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Замовлення не знайдено' });
    if (existing.clientId !== userId) return res.status(403).json({ error: 'Доступ заборонено' });
    if (existing.status === OrderStatus.IN_PROGRESS) {
      return res.status(400).json({ error: 'Не можна видалити замовлення в роботі' });
    }

    await prisma.order.delete({ where: { id } });
    res.json({ message: 'Замовлення видалено' });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/my — client's own orders
export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const clientId = (req as any).user.userId;
    const orders = await prisma.order.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
      include: {
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
        payment: true,
      },
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};
