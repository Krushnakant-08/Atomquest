import prisma from '../prisma/client';
import { AchievementStatus, CheckInPeriod, UoMType } from '@prisma/client';
import { computeProgressScore } from '../utils/score.calculator';
import { createNotification } from '../utils/notification';

// ──────────────────────────────────────────────
// Achievement Tracking (Phase 5)
// ──────────────────────────────────────────────

/**
 * Get all achievements for a goal sheet in a specific period.
 */
export const getAchievements = async (sheetId: string, period: CheckInPeriod) => {
  const goals = await prisma.goal.findMany({
    where: { goalSheetId: sheetId },
    include: {
      thrustArea: true,
      achievements: {
        where: { period },
      },
    },
  });

  return goals.map((goal) => ({
    goalId: goal.id,
    title: goal.title,
    thrustArea: goal.thrustArea.name,
    uomType: goal.uomType,
    target: goal.target,
    targetDate: goal.targetDate,
    weightage: goal.weightage,
    achievement: goal.achievements[0] || null,
  }));
};

/**
 * Log or update an employee's actual achievement for a goal in a specific period.
 * Computes and stores the progress score.
 * If the goal is shared, syncs the achievement to all linked goals.
 */
export const logAchievement = async (
  goalId: string,
  period: CheckInPeriod,
  userId: string,
  data: {
    actualValue?: number;
    actualDate?: string;
    status: AchievementStatus | string;
  }
) => {
  // Verify the goal belongs to the user and is locked
  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: {
      goalSheet: { include: { user: true } },
      sharedGoal: true,
    },
  });

  if (!goal) throw new Error('GOAL_NOT_FOUND');
  if (goal.goalSheet.userId !== userId) throw new Error('FORBIDDEN');
  if (goal.goalSheet.status !== 'LOCKED') {
    throw new Error('GOALS_NOT_LOCKED');
  }

  // Compute progress score
  const progressScore = computeProgressScore(
    { uomType: goal.uomType, target: goal.target, targetDate: goal.targetDate },
    {
      actualValue: data.actualValue ?? null,
      actualDate: data.actualDate ? new Date(data.actualDate) : null,
    }
  );

  // Upsert achievement
  const achievement = await prisma.achievement.upsert({
    where: { goalId_period: { goalId, period } },
    update: {
      actualValue: data.actualValue,
      actualDate: data.actualDate ? new Date(data.actualDate) : null,
      status: data.status as AchievementStatus,
      progressScore,
    },
    create: {
      goalId,
      period,
      actualValue: data.actualValue,
      actualDate: data.actualDate ? new Date(data.actualDate) : null,
      status: data.status as AchievementStatus,
      progressScore,
    },
  });

  // If shared goal → sync achievement to all linked employees
  if (goal.isShared && goal.sharedGoal) {
    await syncSharedGoalAchievement(goal.sharedGoal.linkedGoalIds, period, achievement);
  }

  // Notify manager
  if (goal.goalSheet.user.managerId) {
    await createNotification(
      goal.goalSheet.user.managerId,
      'CHECKIN_REMINDER',
      `${goal.goalSheet.user.name} logged ${period} achievement for "${goal.title}".`,
      `/manager/team/${goal.goalSheet.userId}`
    );
  }

  return achievement;
};

/**
 * Sync an achievement to all linked goals (shared goal propagation).
 */
async function syncSharedGoalAchievement(
  linkedGoalIds: string[],
  period: CheckInPeriod,
  sourceAchievement: {
    actualValue: number | null;
    actualDate: Date | null;
    status: AchievementStatus;
    progressScore: number | null;
  }
) {
  for (const linkedGoalId of linkedGoalIds) {
    try {
      await prisma.achievement.upsert({
        where: { goalId_period: { goalId: linkedGoalId, period } },
        update: {
          actualValue: sourceAchievement.actualValue,
          actualDate: sourceAchievement.actualDate,
          status: sourceAchievement.status,
          progressScore: sourceAchievement.progressScore,
        },
        create: {
          goalId: linkedGoalId,
          period,
          actualValue: sourceAchievement.actualValue,
          actualDate: sourceAchievement.actualDate,
          status: sourceAchievement.status,
          progressScore: sourceAchievement.progressScore,
        },
      });
    } catch (error) {
      console.error(`Failed to sync achievement to linked goal ${linkedGoalId}:`, error);
    }
  }
}

// ──────────────────────────────────────────────
// Manager Check-ins
// ──────────────────────────────────────────────

/**
 * Get the planned vs actual view for a manager's team in a specific period.
 */
export const getTeamCheckInView = async (managerId: string, period: CheckInPeriod) => {
  const employees = await prisma.user.findMany({
    where: { managerId },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      goalSheets: {
        where: { cycle: { isActive: true } },
        include: {
          goals: {
            include: {
              thrustArea: true,
              achievements: { where: { period } },
            },
          },
        },
      },
    },
  });

  return employees.map((emp) => {
    const sheet = emp.goalSheets[0];
    return {
      employee: { id: emp.id, name: emp.name, email: emp.email, department: emp.department },
      goals: sheet?.goals.map((goal) => ({
        id: goal.id,
        title: goal.title,
        thrustArea: goal.thrustArea.name,
        uomType: goal.uomType,
        target: goal.target,
        targetDate: goal.targetDate,
        weightage: goal.weightage,
        achievement: goal.achievements[0] || null,
      })) || [],
    };
  });
};

/**
 * Manager submits a check-in comment for an employee.
 */
export const submitCheckIn = async (
  managerId: string,
  employeeId: string,
  period: CheckInPeriod,
  comment: string
) => {
  // Verify manager relationship
  const employee = await prisma.user.findUnique({ where: { id: employeeId } });
  if (!employee) throw new Error('EMPLOYEE_NOT_FOUND');
  if (employee.managerId !== managerId) throw new Error('NOT_EMPLOYEE_MANAGER');

  const checkIn = await prisma.checkIn.upsert({
    where: {
      managerId_employeeId_period: { managerId, employeeId, period },
    },
    update: { comment },
    create: { managerId, employeeId, period, comment },
  });

  return checkIn;
};

/**
 * Get check-in history for an employee.
 */
export const getCheckInHistory = async (employeeId: string, period?: CheckInPeriod) => {
  return prisma.checkIn.findMany({
    where: {
      employeeId,
      ...(period && { period }),
    },
    include: {
      manager: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// ──────────────────────────────────────────────
// Cycle Info
// ──────────────────────────────────────────────

/**
 * Get the active cycle and determine the current open period.
 */
export const getActiveCycleInfo = async () => {
  const cycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!cycle) throw new Error('NO_ACTIVE_CYCLE');

  const now = new Date();
  let currentPeriod: CheckInPeriod | null = null;

  // Determine which check-in window is currently open
  if (now >= cycle.q1OpenDate && now < cycle.q2OpenDate) {
    currentPeriod = 'Q1';
  } else if (now >= cycle.q2OpenDate && now < cycle.q3OpenDate) {
    currentPeriod = 'Q2';
  } else if (now >= cycle.q3OpenDate && now < cycle.q4OpenDate) {
    currentPeriod = 'Q3';
  } else if (now >= cycle.q4OpenDate) {
    currentPeriod = 'Q4_ANNUAL';
  }

  return { cycle, currentPeriod };
};
