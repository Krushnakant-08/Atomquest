import { Router } from 'express';
import * as goalController from '../controllers/goal.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

// All goal routes require authentication
router.use(authenticate);

// ── Employee Goal Sheet ──────────────────────
router.get('/my-sheet', goalController.getMySheet);
router.post('/sheet/:sheetId/goal', goalController.addGoal);
router.put('/:goalId', goalController.updateGoal);
router.delete('/:goalId', goalController.deleteGoal);
router.post('/sheet/:sheetId/submit', goalController.submitSheet);

// ── Manager: Approval Workflow ───────────────
router.get('/team', authorize('MANAGER', 'ADMIN'), goalController.getTeamSheets);
router.put('/sheet/:sheetId/approve', authorize('MANAGER', 'ADMIN'), goalController.approveSheet);
router.put('/sheet/:sheetId/return', authorize('MANAGER', 'ADMIN'), goalController.returnSheet);
router.put('/:goalId/inline-edit', authorize('MANAGER', 'ADMIN'), goalController.inlineEdit);

// ── Shared Goals ─────────────────────────────
router.post('/shared/push', authorize('MANAGER', 'ADMIN'), goalController.pushSharedGoal);
router.get('/shared/:sheetId', goalController.getSharedGoals);

// ── Admin: Unlock ────────────────────────────
router.put('/sheet/:sheetId/unlock', authorize('ADMIN'), goalController.unlockSheet);

export default router;
