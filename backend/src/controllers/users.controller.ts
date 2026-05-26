import { Request, Response, NextFunction } from 'express';
import { prisma } from '../services/prisma.service';
import { SkillLevel } from '@prisma/client';

// GET /api/users/freelancers — search freelancers
export const getFreelancers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      skills, minRate, maxRate, isVerified,
      page = '1', limit = '20', search, sortBy = 'rating'
    } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const where: any = { role: 'FREELANCER', freelancerProfile: { isNot: null } };

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { freelancerProfile: { bio: { contains: search as string, mode: 'insensitive' } } },
      ];
    }
    if (isVerified === 'true') {
      where.freelancerProfile = { ...where.freelancerProfile, isVerified: true };
    }
    if (minRate) {
      where.freelancerProfile = { ...where.freelancerProfile,
        hourlyRate: { gte: parseFloat(minRate as string) } };
    }
    if (maxRate) {
      where.freelancerProfile = { ...where.freelancerProfile,
        hourlyRate: { ...where.freelancerProfile?.hourlyRate, lte: parseFloat(maxRate as string) } };
    }
    if (skills) {
      const skillArr = (skills as string).split(',');
      where.freelancerProfile = {
        ...where.freelancerProfile,
        skills: { some: { skill: { name: { in: skillArr } } } }
      };
    }

    const orderBy: any = sortBy === 'rate'
      ? { freelancerProfile: { hourlyRate: 'asc' } }
      : { freelancerProfile: { rating: 'desc' } };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where, skip, take, orderBy,
        select: {
          id: true, name: true, avatar: true, isVerified: true,
          freelancerProfile: {
            select: {
              hourlyRate: true, rating: true, reviewCount: true,
              isVerified: true, bio: true,
              skills: { include: { skill: true } }
            }
          }
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ freelancers: users, total, page: parseInt(page as string), pages: Math.ceil(total / take) });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/:id
export const getUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, name: true, avatar: true, isVerified: true, createdAt: true,
        freelancerProfile: {
          include: { skills: { include: { skill: true } } }
        },
        reviewsReceived: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { fromUser: { select: { id: true, name: true, avatar: true } } }
        }
      },
    });
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/me — update own profile
export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    const { name, bio, hourlyRate, portfolio, skills } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, freelancerProfile: true }
    });
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });

    await prisma.user.update({
      where: { id: userId },
      data: { ...(name && { name }) },
    });

    if (user.role === 'FREELANCER' && user.freelancerProfile) {
      const profileUpdate: any = {};
      if (bio !== undefined) profileUpdate.bio = bio;
      if (hourlyRate !== undefined) profileUpdate.hourlyRate = parseFloat(hourlyRate);
      if (portfolio !== undefined) profileUpdate.portfolio = portfolio;

      if (skills?.length) {
        await prisma.freelancerSkill.deleteMany({ where: { freelancerId: user.freelancerProfile.id } });
        profileUpdate.skills = {
          create: skills.map((s: { skillId: string; level?: SkillLevel }) => ({
            skillId: s.skillId,
            level: s.level || SkillLevel.INTERMEDIATE,
          })),
        };
      }

      await prisma.freelancerProfile.update({
        where: { id: user.freelancerProfile.id },
        data: profileUpdate,
      });
    }

    const updated = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, avatar: true, role: true, isVerified: true,
        freelancerProfile: { include: { skills: { include: { skill: true } } } }
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// POST /api/users/me/avatar
export const uploadAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user.userId;
    // In production: upload to R2, get URL
    // For MVP: accept URL from body
    const { avatarUrl } = req.body;
    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatar: avatarUrl },
      select: { id: true, avatar: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// POST /api/users/:id/review
export const createReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const fromUserId = (req as any).user.userId;
    const toUserId = req.params.id;
    const { rating, comment, orderId } = req.body;

    if (fromUserId === toUserId) {
      return res.status(400).json({ error: 'Не можна залишити відгук собі' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Рейтинг має бути від 1 до 5' });
    }

    const review = await prisma.review.create({
      data: { fromUserId, toUserId, orderId, rating, comment },
      include: { fromUser: { select: { id: true, name: true, avatar: true } } },
    });

    // Update freelancer avg rating
    const stats = await prisma.review.aggregate({
      where: { toUserId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const profile = await prisma.freelancerProfile.findUnique({ where: { userId: toUserId } });
    if (profile) {
      await prisma.freelancerProfile.update({
        where: { userId: toUserId },
        data: {
          rating: stats._avg.rating || 0,
          reviewCount: stats._count.rating,
        },
      });
    }

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
};
