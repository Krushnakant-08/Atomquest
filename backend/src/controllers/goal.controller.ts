import { Request, Response } from 'express';
import * as goalService from '../services/goal.service';

// ──────────────────────────────────────────────
// Goal Sheet Operations
// ──────────────────────────────────────────────

/**
 * GET /api/goals/my-sheet
 * Get the current user's goal sheet for the active cycle.
 */
export const getMySheet = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheet = await goalService.getMyGoalSheet(req.user!.userId);
    res.json(sheet);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * POST /api/goals/sheet/:sheetId/goal
 * Add a goal to a goal sheet.
 */
export const addGoal = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const goal = await goalService.addGoalToSheet(sheetId, req.user!.userId, req.body);
    res.status(201).json(goal);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * PUT /api/goals/:goalId
 * Edit an existing goal (pre-submit only).
 */
export const updateGoal = async (req: Request, res: Response): Promise<void> => {
  try {
    const goalId = req.params.goalId as string;
    const goal = await goalService.updateGoal(goalId, req.user!.userId, req.body);
    res.json(goal);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * DELETE /api/goals/:goalId
 * Remove a goal from a sheet.
 */
export const deleteGoal = async (req: Request, res: Response): Promise<void> => {
  try {
    const goalId = req.params.goalId as string;
    const result = await goalService.deleteGoal(goalId, req.user!.userId);
    res.json(result);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

// ──────────────────────────────────────────────
// Submission & Approval Workflow
// ──────────────────────────────────────────────

/**
 * POST /api/goals/sheet/:sheetId/submit
 * Submit goal sheet for manager approval.
 */
export const submitSheet = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const sheet = await goalService.submitGoalSheet(sheetId, req.user!.userId);
    res.json(sheet);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * PUT /api/goals/sheet/:sheetId/approve
 * Manager approves a goal sheet (locks goals).
 */
export const approveSheet = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const sheet = await goalService.approveGoalSheet(sheetId, req.user!.userId);
    res.json(sheet);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * PUT /api/goals/sheet/:sheetId/return
 * Manager returns a goal sheet for rework.
 */
export const returnSheet = async (req: Request, res: Response): Promise<void> => {
  try {
    const { comment } = req.body;
    if (!comment) {
      res.status(400).json({ error: 'Comment is required when returning a goal sheet' });
      return;
    }
    const sheetId = req.params.sheetId as string;
    const sheet = await goalService.returnGoalSheet(sheetId, req.user!.userId, comment);
    res.json(sheet);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * PUT /api/goals/sheet/:sheetId/unlock
 * Admin unlocks a locked goal sheet.
 */
export const unlockSheet = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const sheet = await goalService.unlockGoalSheet(sheetId, req.user!.userId);
    res.json(sheet);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

// ──────────────────────────────────────────────
// Manager: Team & Inline Edit
// ──────────────────────────────────────────────

/**
 * GET /api/goals/team
 * Get all goal sheets for manager's direct reports.
 */
export const getTeamSheets = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheets = await goalService.getTeamGoalSheets(req.user!.userId);
    res.json(sheets);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * PUT /api/goals/:goalId/inline-edit
 * Manager inline edit of target/weightage during review.
 */
export const inlineEdit = async (req: Request, res: Response): Promise<void> => {
  try {
    const goalId = req.params.goalId as string;
    const goal = await goalService.inlineEditGoal(goalId, req.user!.userId, req.body);
    res.json(goal);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

// ──────────────────────────────────────────────
// Shared Goals
// ──────────────────────────────────────────────

/**
 * POST /api/goals/shared/push
 * Push a shared KPI to multiple employees.
 */
export const pushSharedGoal = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await goalService.pushSharedGoal(req.user!.userId, req.body);
    res.status(201).json(result);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

/**
 * GET /api/goals/shared/:sheetId
 * Get shared goals on a specific sheet.
 */
export const getSharedGoals = async (req: Request, res: Response): Promise<void> => {
  try {
    const sheetId = req.params.sheetId as string;
    const goals = await goalService.getSharedGoals(sheetId);
    res.json(goals);
  } catch (error: any) {
    handleGoalError(res, error);
  }
};

// ──────────────────────────────────────────────
// Error Handler
// ──────────────────────────────────────────────

function handleGoalError(res: Response, error: any) {
  const errorMap: Record<string, { status: number; message: string }> = {
    GOAL_SHEET_NOT_FOUND: { status: 404, message: 'Goal sheet not found' },
    GOAL_NOT_FOUND: { status: 404, message: 'Goal not found' },
    SOURCE_GOAL_NOT_FOUND: { status: 404, message: 'Source goal not found' },
    NO_ACTIVE_CYCLE: { status: 400, message: 'No active goal cycle. Please contact your admin.' },
    FORBIDDEN: { status: 403, message: 'You do not have access to this resource' },
    NOT_EMPLOYEE_MANAGER: { status: 403, message: 'You are not the manager of this employee' },
    GOAL_SHEET_LOCKED: { status: 400, message: 'Goal sheet is locked and cannot be modified' },
    MAX_GOALS_EXCEEDED: { status: 400, message: 'Maximum 8 goals per sheet allowed' },
    MIN_WEIGHTAGE_VIOLATION: { status: 400, message: 'Each goal must have at least 10% weightage' },
    WEIGHTAGE_NOT_100: { status: 400, message: 'Total weightage must equal exactly 100%' },
    NO_GOALS: { status: 400, message: 'Goal sheet has no goals' },
    INVALID_STATUS_FOR_SUBMISSION: { status: 400, message: 'Goal sheet can only be submitted from DRAFT or RETURNED status' },
    INVALID_STATUS_FOR_APPROVAL: { status: 400, message: 'Only submitted goal sheets can be approved' },
    INVALID_STATUS_FOR_RETURN: { status: 400, message: 'Only submitted goal sheets can be returned' },
    SHEET_NOT_LOCKED: { status: 400, message: 'Goal sheet is not locked' },
    SHEET_NOT_IN_REVIEW: { status: 400, message: 'Goal sheet must be in submitted status for inline editing' },
  };

  const mapped = errorMap[error.message];
  if (mapped) {
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  console.error('Goal controller error:', error);
  res.status(500).json({ error: 'Internal server error' });
}
