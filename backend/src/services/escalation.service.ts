import prisma from '../prisma/client';
import { createNotification } from '../utils/notification';

// ──────────────────────────────────────────────
// Escalation Engine (Phase 7)
// ──────────────────────────────────────────────

/**
 * Run all active escalation rules.
 * Designed to be called by a cron job (e.g., every day at 9 AM).
 */
export const runEscalations = async () => {
  const rules = await prisma.escalationRule.findMany({ where: { isActive: true } });
  const results: Array<{ trigger: string; escalated: number }> = [];

  for (const rule of rules) {
    let escalated = 0;

    switch (rule.trigger) {
      case 'GOAL_NOT_SUBMITTED':
        escalated = await handleGoalNotSubmitted(rule);
        break;
      case 'GOAL_NOT_APPROVED':
        escalated = await handleGoalNotApproved(rule);
        break;
      case 'CHECKIN_MISSED':
        escalated = await handleCheckInMissed(rule);
        break;
    }

    results.push({ trigger: rule.trigger, escalated });
  }

  return results;
};

/**
 * Find employees who haven't submitted goals within threshold days.
 */
async function handleGoalNotSubmitted(rule: any) {
  const activeCycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!activeCycle) return 0;

  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - rule.thresholdDays);

  // Only escalate if the goal open date was before threshold
  if (activeCycle.goalOpenDate > thresholdDate) return 0;

  // Find employees without a submitted/locked goal sheet
  const employees = await prisma.user.findMany({
    where: {
      role: 'EMPLOYEE',
      goalSheets: {
        none: {
          cycleId: activeCycle.id,
          status: { in: ['SUBMITTED', 'LOCKED', 'APPROVED'] },
        },
      },
    },
    include: {
      manager: { select: { id: true, name: true } },
    },
  });

  let escalated = 0;

  for (const emp of employees) {
    if (rule.notifyEmployee) {
      await createNotification(
        emp.id,
        'ESCALATION',
        `Reminder: Your goals for the current cycle are not yet submitted. Please submit before the deadline.`,
        '/employee/goals/create'
      );
    }

    if (rule.notifyManager && emp.managerId) {
      await createNotification(
        emp.managerId,
        'ESCALATION',
        `${emp.name} has not submitted their goals for the current cycle (${rule.thresholdDays}+ days since opening).`,
        '/manager/dashboard'
      );
    }

    escalated++;
  }

  return escalated;
}

/**
 * Find submitted sheets awaiting approval beyond threshold.
 */
async function handleGoalNotApproved(rule: any) {
  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - rule.thresholdDays);

  const pendingSheets = await prisma.goalSheet.findMany({
    where: {
      status: 'SUBMITTED',
      submittedAt: { lt: thresholdDate },
    },
    include: {
      user: {
        include: { manager: { select: { id: true, name: true } } },
      },
    },
  });

  let escalated = 0;

  for (const sheet of pendingSheets) {
    if (rule.notifyManager && sheet.user.managerId) {
      await createNotification(
        sheet.user.managerId,
        'ESCALATION',
        `${sheet.user.name}'s goals have been pending approval for ${rule.thresholdDays}+ days.`,
        `/manager/approve/${sheet.id}`
      );
    }

    if (rule.notifyEmployee) {
      await createNotification(
        sheet.userId,
        'ESCALATION',
        `Your goal sheet has been pending manager approval for ${rule.thresholdDays}+ days.`,
        `/employee/dashboard`
      );
    }

    escalated++;
  }

  return escalated;
}

/**
 * Find employees who haven't logged achievements in the current open window.
 */
async function handleCheckInMissed(rule: any) {
  const activeCycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!activeCycle) return 0;

  // Determine current period
  const now = new Date();
  let currentPeriod: string | null = null;

  if (now >= activeCycle.q4OpenDate) currentPeriod = 'Q4_ANNUAL';
  else if (now >= activeCycle.q3OpenDate) currentPeriod = 'Q3';
  else if (now >= activeCycle.q2OpenDate) currentPeriod = 'Q2';
  else if (now >= activeCycle.q1OpenDate) currentPeriod = 'Q1';

  if (!currentPeriod) return 0;

  // Find employees with locked goals but no achievements in current period
  const employees = await prisma.user.findMany({
    where: {
      role: 'EMPLOYEE',
      goalSheets: {
        some: {
          cycleId: activeCycle.id,
          status: 'LOCKED',
          goals: {
            some: {
              achievements: { none: { period: currentPeriod as any } },
            },
          },
        },
      },
    },
    include: { manager: { select: { id: true } } },
  });

  let escalated = 0;

  for (const emp of employees) {
    if (rule.notifyEmployee) {
      await createNotification(
        emp.id,
        'ESCALATION',
        `Reminder: Please log your ${currentPeriod} achievements. The check-in window is open.`,
        `/employee/checkin/${currentPeriod}`
      );
    }

    if (rule.notifyManager && emp.managerId) {
      await createNotification(
        emp.managerId,
        'ESCALATION',
        `${emp.name} hasn't logged ${currentPeriod} achievements yet.`,
        `/manager/dashboard`
      );
    }

    escalated++;
  }

  return escalated;
}
