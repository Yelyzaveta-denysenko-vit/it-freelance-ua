import { Router } from 'express';
import { createApplication, getOrderApplications, acceptApplication, getMyApplications } from '../controllers/applications.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

export const applicationsRouter = Router();
applicationsRouter.post('/', authenticate, requireRole('FREELANCER'), createApplication);
applicationsRouter.get('/my', authenticate, getMyApplications);
applicationsRouter.get('/order/:orderId', authenticate, getOrderApplications);
applicationsRouter.patch('/:id/accept', authenticate, requireRole('CLIENT'), acceptApplication);
