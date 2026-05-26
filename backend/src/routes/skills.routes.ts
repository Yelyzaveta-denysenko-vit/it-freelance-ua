import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma.service';

export const skillsRouter = Router();

// GET /api/skills
skillsRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const skills = await prisma.skill.findMany({ orderBy: { name: 'asc' } });
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: 'Помилка отримання навичок' });
  }
});

// GET /api/skills/categories
skillsRouter.get('/categories', async (_req: Request, res: Response) => {
  try {
    const skills = await prisma.skill.findMany({ orderBy: { category: 'asc' } });
    const grouped = skills.reduce((acc: Record<string, string[]>, skill) => {
      if (!acc[skill.category]) acc[skill.category] = [];
      acc[skill.category].push(skill.name);
      return acc;
    }, {});
    res.json(grouped);
  } catch (error) {
    res.status(500).json({ error: 'Помилка отримання категорій' });
  }
});
