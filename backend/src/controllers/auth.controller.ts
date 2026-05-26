import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../services/prisma.service';
import { Role } from '@prisma/client';

const generateTokens = (userId: string, role: Role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
  return { accessToken, refreshToken };
};

// POST /api/auth/register
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name, role } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Користувач з таким email вже існує' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userRole: Role = role === 'FREELANCER' ? Role.FREELANCER : Role.CLIENT;

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: userRole,
        freelancerProfile: userRole === Role.FREELANCER ? { create: {} } : undefined,
      },
      select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
    });

    const tokens = generateTokens(user.id, userRole);
    res.status(201).json({ user, ...tokens });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Невірний email або пароль' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Невірний email або пароль' });
    }

    const tokens = generateTokens(user.id, user.role);
    const { passwordHash: _, ...safeUser } = user;
    res.json({ user: safeUser, ...tokens });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ error: 'Refresh token відсутній' });

    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as { userId: string };
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) return res.status(401).json({ error: 'Користувача не знайдено' });

    const tokens = generateTokens(user.id, user.role);
    res.json(tokens);
  } catch (err) {
    res.status(401).json({ error: 'Недійсний refresh token' });
  }
};

// GET /api/auth/me
export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: (req as any).user.userId },
      select: {
        id: true, email: true, name: true, role: true, avatar: true,
        isVerified: true, createdAt: true,
        freelancerProfile: {
          include: { skills: { include: { skill: true } } }
        }
      },
    });
    if (!user) return res.status(404).json({ error: 'Користувача не знайдено' });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/google — Google OAuth callback
export const googleAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { googleId, email, name, avatar, role } = req.body;

    let user = await prisma.user.findUnique({ where: { googleId } });

    if (!user) {
      user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId, avatar: avatar || user.avatar },
        });
      } else {
        const userRole: Role = role === 'FREELANCER' ? Role.FREELANCER : Role.CLIENT;
        user = await prisma.user.create({
          data: {
            googleId, email, name, avatar, role: userRole,
            freelancerProfile: userRole === Role.FREELANCER ? { create: {} } : undefined,
          },
        });
      }
    }

    const tokens = generateTokens(user.id, user.role);
    const { passwordHash: _, ...safeUser } = user;
    res.json({ user: safeUser, ...tokens });
  } catch (err) {
    next(err);
  }
};
