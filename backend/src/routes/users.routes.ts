import { Router } from 'express';
import { getFreelancers, getUser, updateProfile, uploadAvatar, createReview } from '../controllers/users.controller';
import { authenticate } from '../middleware/auth.middleware';

export const usersRouter = Router();
usersRouter.get('/freelancers', getFreelancers);
usersRouter.get('/:id', getUser);
usersRouter.patch('/me', authenticate, updateProfile);
usersRouter.post('/me/avatar', authenticate, uploadAvatar);
usersRouter.post('/:id/review', authenticate, createReview);
