import { Router } from 'express';
import * as achievementController from '../controllers/achievement.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

// All check-in/achievement routes require authentication
router.use(authenticate);

// ── Achievement Tracking (Employee) ──────────
router.get('/achievements/:sheetId/:period', achievementController.getAchievements);
router.put('/achievements/:goalId/:period', achievementController.logAchievement);

// ── Manager Check-ins ────────────────────────
router.get('/team/:period', authorize('MANAGER', 'ADMIN'), achievementController.getTeamCheckInView);
router.post('/', authorize('MANAGER', 'ADMIN'), achievementController.submitCheckIn);
router.get('/:employeeId/:period', achievementController.getCheckInHistory);

export default router;
