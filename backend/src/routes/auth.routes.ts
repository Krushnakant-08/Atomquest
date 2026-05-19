import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);

// Azure AD SSO routes
router.get('/azure/login', authController.azureLogin);
router.get('/azure/callback', authController.azureCallback);

// Protected routes
router.get('/me', authenticate, authController.me);

export default router;
