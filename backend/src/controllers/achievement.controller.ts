import { Request, Response } from 'express';
import { CheckInPeriod } from '@prisma/client';
import * as achievementService from '../services/achievement.service';

/**
 * GET /api/achievements/:sheetId/:period
 * Get all achievements for a goal sheet in a specific period.
 */
export const getAchievements = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const period = req.params.period as string;
    const achievements = await achievementService.getAchievements(sheetId, period as CheckInPeriod);
    res.json(achievements);
  } catch (error: any) {
    handleError(res, error);
  }
};

/**
 * PUT /api/achievements/:goalId/:period
 * Employee logs actual achievement for a goal in a specific period.
 */
export const logAchievement = async (req: Request, res: Response): Promise<void> => {
  try {
    const goalId = req.params.goalId as string;
    const period = req.params.period as string;
    const achievement = await achievementService.logAchievement(
      goalId,
      period as CheckInPeriod,
      req.user!.userId,
      req.body
    );
    res.json(achievement);
  } catch (error: any) {
    handleError(res, error);
  }
};

/**
 * GET /api/checkins/team/:period
 * Manager views planned vs actual for their team.
 */
export const getTeamCheckInView = async (req: Request, res: Response): Promise<void> => {
  try {
    const period = req.params.period as string;
    const view = await achievementService.getTeamCheckInView(req.user!.userId, period as CheckInPeriod);
    res.json(view);
  } catch (error: any) {
    handleError(res, error);
  }
};

/**
 * POST /api/checkins
 * Manager submits a check-in comment for an employee.
 */
export const submitCheckIn = async (req: Request, res: Response): Promise<void> => {
  try {
    const { employeeId, period, comment } = req.body;

    if (!employeeId || !period || !comment) {
      res.status(400).json({ error: 'employeeId, period, and comment are required' });
      return;
    }

    const checkIn = await achievementService.submitCheckIn(
      req.user!.userId,
      employeeId,
      period as CheckInPeriod,
      comment
    );
    res.status(201).json(checkIn);
  } catch (error: any) {
    handleError(res, error);
  }
};

/**
 * GET /api/checkins/:employeeId/:period
 * Get check-in history for an employee.
 */
export const getCheckInHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const employeeId = req.params.employeeId as string;
    const period = req.params.period as string | undefined;
    const history = await achievementService.getCheckInHistory(
      employeeId,
      period ? (period as CheckInPeriod) : undefined
    );
    res.json(history);
  } catch (error: any) {
    handleError(res, error);
  }
};

/**
 * GET /api/cycles/active
 * Returns active cycle + current open period.
 */
export const getActiveCycle = async (_req: Request, res: Response): Promise<void> => {
  try {
    const info = await achievementService.getActiveCycleInfo();
    res.json(info);
  } catch (error: any) {
    handleError(res, error);
  }
};

// ──────────────────────────────────────────────
// Error Handler
// ──────────────────────────────────────────────

function handleError(res: Response, error: any) {
  const errorMap: Record<string, { status: number; message: string }> = {
    GOAL_NOT_FOUND: { status: 404, message: 'Goal not found' },
    EMPLOYEE_NOT_FOUND: { status: 404, message: 'Employee not found' },
    NO_ACTIVE_CYCLE: { status: 400, message: 'No active goal cycle' },
    FORBIDDEN: { status: 403, message: 'Access denied' },
    NOT_EMPLOYEE_MANAGER: { status: 403, message: 'You are not the manager of this employee' },
    GOALS_NOT_LOCKED: { status: 400, message: 'Achievements can only be logged for locked (approved) goals' },
    CHECK_IN_WINDOW_CLOSED: { status: 400, message: 'Check-in window is not currently open for this period' },
  };

  const mapped = errorMap[error.message];
  if (mapped) {
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  if (error.message?.startsWith('CHECK_IN_WINDOW_CLOSED:')) {
    res.status(400).json({ error: error.message });
    return;
  }

  console.error('Achievement controller error:', error);
  res.status(500).json({ error: 'Internal server error' });
}
