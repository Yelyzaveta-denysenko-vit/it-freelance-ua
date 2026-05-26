import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error('Error:', err);

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Запис вже існує' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Запис не знайдено' });
  }

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Внутрішня помилка сервера';
  res.status(status).json({ error: message });
};
