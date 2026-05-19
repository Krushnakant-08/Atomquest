import prisma from '../prisma/client';
import { GoalStatus, UoMType, CheckInPeriod } from '@prisma/client';
import { CreateGoalBody, UpdateGoalBody, InlineEditBody, SharedGoalPushBody } from '../types';
import { createAuditLog } from '../utils/audit';
import { createNotification } from '../utils/notification';

// ──────────────────────────────────────────────
// Goal Sheet Operations
// ──────────────────────────────────────────────

/**
 * Get the current goal sheet for a user in the active cycle.
 * Auto-creates one if it doesn't exist.
 */
export const getMyGoalSheet = async (userId: string) => {
  const activeCycle = await getActiveCycle();

  let sheet = await prisma.goalSheet.findUnique({
    where: { userId_cycleId: { userId, cycleId: activeCycle.id } },
    include: {
      goals: {
        include: {
          thrustArea: true,
          achievements: true,
          sharedGoal: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      cycle: true,
    },
  });

  if (!sheet) {
    sheet = await prisma.goalSheet.create({
      data: { userId, cycleId: activeCycle.id },
      include: {
        goals: {
          include: {
            thrustArea: true,
            achievements: true,
            sharedGoal: true,
          },
        },
        cycle: true,
      },
    });
  }

  return sheet;
};

/**
 * Add a goal to a goal sheet. Enforces max 8 goals.
 */
export const addGoalToSheet = async (sheetId: string, userId: string, data: CreateGoalBody) => {
  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { goals: true },
  });

  if (!sheet) throw new Error('GOAL_SHEET_NOT_FOUND');
  if (sheet.userId !== userId) throw new Error('FORBIDDEN');
  if (sheet.status === 'LOCKED' || sheet.status === 'APPROVED') {
    throw new Error('GOAL_SHEET_LOCKED');
  }

  // Rule 1: Max 8 goals
  if (sheet.goals.length >= 8) {
    throw new Error('MAX_GOALS_EXCEEDED');
  }

  // Rule 2: Min 10% weightage
  if (data.weightage < 10) {
    throw new Error('MIN_WEIGHTAGE_VIOLATION');
  }

  const goal = await prisma.goal.create({
    data: {
      goalSheetId: sheetId,
      thrustAreaId: data.thrustAreaId,
      title: data.title,
      description: data.description,
      uomType: data.uomType as UoMType,
      target: data.target,
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
      weightage: data.weightage,
      isShared: data.isShared || false,
    },
    include: { thrustArea: true },
  });

  // Reset sheet status to DRAFT if it was RETURNED
  if (sheet.status === 'RETURNED') {
    await prisma.goalSheet.update({
      where: { id: sheetId },
      data: { status: 'DRAFT' },
    });
  }

  return goal;
};

/**
 * Update an existing goal. Only allowed before submission or if sheet is RETURNED.
 */
export const updateGoal = async (goalId: string, userId: string, data: UpdateGoalBody) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: true },
  });

  if (!goal) throw new Error('GOAL_NOT_FOUND');
  if (goal.goalSheet.userId !== userId) throw new Error('FORBIDDEN');
  if (goal.goalSheet.status === 'LOCKED' || goal.goalSheet.status === 'APPROVED') {
    throw new Error('GOAL_SHEET_LOCKED');
  }

  if (data.weightage !== undefined && data.weightage < 10) {
    throw new Error('MIN_WEIGHTAGE_VIOLATION');
  }

  const updated = await prisma.goal.update({
    where: { id: goalId },
    data: {
      ...(data.thrustAreaId && { thrustAreaId: data.thrustAreaId }),
      ...(data.title && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.uomType && { uomType: data.uomType as UoMType }),
      ...(data.target !== undefined && { target: data.target }),
      ...(data.targetDate !== undefined && { targetDate: data.targetDate ? new Date(data.targetDate) : null }),
      ...(data.weightage !== undefined && { weightage: data.weightage }),
    },
    include: { thrustArea: true },
  });

  return updated;
};

/**
 * Delete a goal. Only allowed before submission or if sheet is RETURNED.
 */
export const deleteGoal = async (goalId: string, userId: string) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: true },
  });

  if (!goal) throw new Error('GOAL_NOT_FOUND');
  if (goal.goalSheet.userId !== userId) throw new Error('FORBIDDEN');
  if (goal.goalSheet.status === 'LOCKED' || goal.goalSheet.status === 'APPROVED') {
    throw new Error('GOAL_SHEET_LOCKED');
  }

  await prisma.goal.delete({ where: { id: goalId } });
  return { deleted: true };
};

// ──────────────────────────────────────────────
// Validation
// ──────────────────────────────────────────────

/**
 * Validate a goal sheet before submission.
 * Checks: max 8 goals, min 10% each, total = 100%.
 */
export const validateGoalSheet = async (sheetId: string) => {
  const goals = await prisma.goal.findMany({ where: { goalSheetId: sheetId } });

  if (goals.length === 0) {
    throw new Error('NO_GOALS');
  }

  // Rule 1: Max 8 goals
  if (goals.length > 8) {
    throw new Error('MAX_GOALS_EXCEEDED');
  }

  // Rule 2: Min 10% weightage per goal
  const underweight = goals.find((g) => g.weightage < 10);
  if (underweight) {
    throw new Error('MIN_WEIGHTAGE_VIOLATION');
  }

  // Rule 3: Total weightage must equal exactly 100%
  const total = goals.reduce((sum, g) => sum + g.weightage, 0);
  if (Math.abs(total - 100) > 0.01) {
    throw new Error('WEIGHTAGE_NOT_100');
  }

  return true;
};

// ──────────────────────────────────────────────
// Submission & Approval Workflow
// ──────────────────────────────────────────────

/**
 * Submit a goal sheet for manager approval.
 */
export const submitGoalSheet = async (sheetId: string, userId: string) => {
  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { user: true },
  });

  if (!sheet) throw new Error('GOAL_SHEET_NOT_FOUND');
  if (sheet.userId !== userId) throw new Error('FORBIDDEN');
  if (sheet.status !== 'DRAFT' && sheet.status !== 'RETURNED') {
    throw new Error('INVALID_STATUS_FOR_SUBMISSION');
  }

  await validateGoalSheet(sheetId);

  const updated = await prisma.goalSheet.update({
    where: { id: sheetId },
    data: {
      status: 'SUBMITTED',
      submittedAt: new Date(),
    },
    include: {
      goals: { include: { thrustArea: true } },
      user: true,
      cycle: true,
    },
  });

  // Notify manager
  if (sheet.user.managerId) {
    await createNotification(
      sheet.user.managerId,
      'GOAL_SUBMITTED',
      `${sheet.user.name} has submitted their goals for review.`,
      `/manager/approve/${sheetId}`
    );
  }

  return updated;
};

/**
 * Manager approves a goal sheet — locks the goals.
 */
export const approveGoalSheet = async (sheetId: string, managerId: string) => {
  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { user: true },
  });

  if (!sheet) throw new Error('GOAL_SHEET_NOT_FOUND');
  if (sheet.status !== 'SUBMITTED') {
    throw new Error('INVALID_STATUS_FOR_APPROVAL');
  }

  // Verify manager relationship
  if (sheet.user.managerId !== managerId) {
    throw new Error('NOT_EMPLOYEE_MANAGER');
  }

  await validateGoalSheet(sheetId);

  const updated = await prisma.goalSheet.update({
    where: { id: sheetId },
    data: {
      status: 'LOCKED',
      approvedAt: new Date(),
      lockedAt: new Date(),
    },
    include: {
      goals: { include: { thrustArea: true } },
      user: true,
    },
  });

  // Audit log
  await createAuditLog(managerId, 'GoalSheet', sheetId, 'APPROVE', 'status', 'SUBMITTED', 'LOCKED');

  // Notify employee
  await createNotification(
    sheet.userId,
    'GOAL_APPROVED',
    'Your goals have been approved and locked.',
    `/employee/goals/${sheetId}`
  );

  return updated;
};

/**
 * Manager returns a goal sheet for rework with a comment.
 */
export const returnGoalSheet = async (sheetId: string, managerId: string, comment: string) => {
  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { user: true },
  });

  if (!sheet) throw new Error('GOAL_SHEET_NOT_FOUND');
  if (sheet.status !== 'SUBMITTED') {
    throw new Error('INVALID_STATUS_FOR_RETURN');
  }

  if (sheet.user.managerId !== managerId) {
    throw new Error('NOT_EMPLOYEE_MANAGER');
  }

  const updated = await prisma.goalSheet.update({
    where: { id: sheetId },
    data: {
      status: 'RETURNED',
      managerComment: comment,
    },
    include: {
      goals: { include: { thrustArea: true } },
      user: true,
    },
  });

  // Audit log
  await createAuditLog(managerId, 'GoalSheet', sheetId, 'RETURN', 'status', 'SUBMITTED', 'RETURNED');

  // Notify employee
  await createNotification(
    sheet.userId,
    'GOAL_RETURNED',
    `Your goals were returned for revision. Comment: ${comment}`,
    `/employee/goals/${sheetId}`
  );

  return updated;
};

/**
 * Admin unlocks a locked goal sheet (exception handling).
 */
export const unlockGoalSheet = async (sheetId: string, adminId: string) => {
  const sheet = await prisma.goalSheet.findUnique({ where: { id: sheetId } });

  if (!sheet) throw new Error('GOAL_SHEET_NOT_FOUND');
  if (sheet.status !== 'LOCKED') {
    throw new Error('SHEET_NOT_LOCKED');
  }

  const updated = await prisma.goalSheet.update({
    where: { id: sheetId },
    data: {
      status: 'DRAFT',
      lockedAt: null,
      approvedAt: null,
    },
  });

  // Audit log
  await createAuditLog(adminId, 'GoalSheet', sheetId, 'UNLOCK', 'status', 'LOCKED', 'DRAFT');

  return updated;
};

// ──────────────────────────────────────────────
// Manager: Team View & Inline Edit
// ──────────────────────────────────────────────

/**
 * Get all goal sheets for a manager's direct reports.
 */
export const getTeamGoalSheets = async (managerId: string) => {
  const activeCycle = await getActiveCycle();

  const sheets = await prisma.goalSheet.findMany({
    where: {
      cycleId: activeCycle.id,
      user: { managerId },
    },
    include: {
      user: { select: { id: true, name: true, email: true, department: true } },
      goals: {
        include: {
          thrustArea: true,
          achievements: true,
        },
      },
      cycle: true,
    },
    orderBy: { user: { name: 'asc' } },
  });

  return sheets;
};

/**
 * Manager inline edit of a goal's target or weightage during review.
 */
export const inlineEditGoal = async (goalId: string, managerId: string, data: InlineEditBody) => {
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: { include: { user: true } } },
  });

  if (!goal) throw new Error('GOAL_NOT_FOUND');

  // Verify this is the manager's employee
  if (goal.goalSheet.user.managerId !== managerId) {
    throw new Error('NOT_EMPLOYEE_MANAGER');
  }

  // Only allow inline edit on submitted sheets
  if (goal.goalSheet.status !== 'SUBMITTED') {
    throw new Error('SHEET_NOT_IN_REVIEW');
  }

  if (data.weightage !== undefined && data.weightage < 10) {
    throw new Error('MIN_WEIGHTAGE_VIOLATION');
  }

  const updateData: any = {};
  if (data.target !== undefined) {
    await createAuditLog(managerId, 'Goal', goalId, 'EDIT', 'target', String(goal.target), String(data.target));
    updateData.target = data.target;
  }
  if (data.weightage !== undefined) {
    await createAuditLog(managerId, 'Goal', goalId, 'EDIT', 'weightage', String(goal.weightage), String(data.weightage));
    updateData.weightage = data.weightage;
  }

  const updated = await prisma.goal.update({
    where: { id: goalId },
    data: updateData,
    include: { thrustArea: true },
  });

  return updated;
};

// ──────────────────────────────────────────────
// Shared Goals
// ──────────────────────────────────────────────

/**
 * Push a shared/departmental KPI goal to multiple employees.
 * Creates a copy of the source goal in each target employee's goal sheet.
 */
export const pushSharedGoal = async (managerId: string, data: SharedGoalPushBody) => {
  const sourceGoal = await prisma.goal.findUnique({
    where: { id: data.sourceGoalId },
    include: { goalSheet: true, thrustArea: true },
  });

  if (!sourceGoal) throw new Error('SOURCE_GOAL_NOT_FOUND');

  const activeCycle = await getActiveCycle();
  const linkedGoalIds: string[] = [];

  for (const employeeId of data.targetEmployeeIds) {
    // Get or create the employee's goal sheet
    let targetSheet = await prisma.goalSheet.findUnique({
      where: { userId_cycleId: { userId: employeeId, cycleId: activeCycle.id } },
      include: { goals: true },
    });

    if (!targetSheet) {
      targetSheet = await prisma.goalSheet.create({
        data: { userId: employeeId, cycleId: activeCycle.id },
        include: { goals: true },
      });
    }

    // Check max goals
    if (targetSheet.goals.length >= 8) {
      continue; // Skip employees at max capacity
    }

    // Create the linked goal copy
    const linkedGoal = await prisma.goal.create({
      data: {
        goalSheetId: targetSheet.id,
        thrustAreaId: sourceGoal.thrustAreaId,
        title: sourceGoal.title,
        description: sourceGoal.description,
        uomType: sourceGoal.uomType,
        target: sourceGoal.target,
        targetDate: sourceGoal.targetDate,
        weightage: sourceGoal.weightage,
        isShared: true,
      },
    });

    linkedGoalIds.push(linkedGoal.id);
  }

  // Create or update the SharedGoal record
  const sharedGoal = await prisma.sharedGoal.upsert({
    where: { sourceGoalId: data.sourceGoalId },
    update: {
      linkedGoalIds: { push: linkedGoalIds },
    },
    create: {
      sourceGoalId: data.sourceGoalId,
      primaryOwnerId: managerId,
      linkedGoalIds,
    },
  });

  // Mark source goal as shared
  await prisma.goal.update({
    where: { id: data.sourceGoalId },
    data: { isShared: true },
  });

  return sharedGoal;
};

/**
 * Get shared goals on a specific goal sheet.
 */
export const getSharedGoals = async (sheetId: string) => {
  const goals = await prisma.goal.findMany({
    where: { goalSheetId: sheetId, isShared: true },
    include: {
      thrustArea: true,
      sharedGoal: true,
      achievements: true,
    },
  });

  return goals;
};

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

async function getActiveCycle() {
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!cycle) throw new Error('NO_ACTIVE_CYCLE');
  return cycle;
}
