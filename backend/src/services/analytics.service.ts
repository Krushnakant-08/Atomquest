import prisma from '../prisma/client';
import { CheckInPeriod } from '@prisma/client';

// ──────────────────────────────────────────────
// Analytics Module (Phase 7)
// ──────────────────────────────────────────────

/**
 * Quarter-on-quarter achievement trend data.
 * Returns average progress score per period, optionally filtered by user/department.
 */
export const getQoQTrends = async (filters?: { userId?: string; department?: string }) => {
  const where: any = {};
  if (filters?.userId) {
    where.goal = { goalSheet: { userId: filters.userId } };
  }
  if (filters?.department) {
    where.goal = { goalSheet: { user: { department: filters.department } } };
  }

  const periods: CheckInPeriod[] = ['Q1', 'Q2', 'Q3', 'Q4_ANNUAL'];
  const trends = [];

  for (const period of periods) {
    const achievements = await prisma.achievement.findMany({
      where: { ...where, period },
      select: { progressScore: true },
    });

    const scores = achievements.filter((a) => a.progressScore !== null).map((a) => a.progressScore!);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    trends.push({
      quarter: period,
      avgScore: Math.round(avgScore * 100) / 100,
      totalGoals: achievements.length,
      goalsWithData: scores.length,
    });
  }

  return trends;
};

/**
 * Completion heatmap: Manager × Quarter matrix of check-in completion rates.
 */
export const getCompletionHeatmap = async () => {
  const managers = await prisma.user.findMany({
    where: { role: 'MANAGER' },
    select: {
      id: true,
      name: true,
      department: true,
      employees: {
        select: { id: true },
      },
    },
  });

  const periods: CheckInPeriod[] = ['Q1', 'Q2', 'Q3', 'Q4_ANNUAL'];
  const heatmapRows = [];

  for (const manager of managers) {
    const row: any = {
      managerId: manager.id,
      managerName: manager.name,
      department: manager.department,
    };

    for (const period of periods) {
      const totalEmployees = manager.employees.length;
      if (totalEmployees === 0) {
        row[period] = 0;
        continue;
      }

      const checkIns = await prisma.checkIn.count({
        where: {
          managerId: manager.id,
          period,
        },
      });

      row[period] = Math.round((checkIns / totalEmployees) * 100);
    }

    heatmapRows.push(row);
  }

  return heatmapRows;
};

/**
 * Goal distribution: Goals by ThrustArea, UoM type, status.
 */
export const getGoalDistribution = async () => {
  const activeCycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!activeCycle) return { byThrustArea: [], byUoM: [], byStatus: [] };

  // By Thrust Area
  const thrustAreas = await prisma.thrustArea.findMany({
    include: {
      goals: {
        where: { goalSheet: { cycleId: activeCycle.id } },
      },
    },
  });

  const byThrustArea = thrustAreas.map((ta) => ({
    thrustArea: ta.name,
    count: ta.goals.length,
  }));

  // By UoM Type
  const goals = await prisma.goal.findMany({
    where: { goalSheet: { cycleId: activeCycle.id } },
  });

  const uomCounts: Record<string, number> = {};
  goals.forEach((g) => {
    uomCounts[g.uomType] = (uomCounts[g.uomType] || 0) + 1;
  });

  const byUoM = Object.entries(uomCounts).map(([type, count]) => ({ type, count }));

  // By Status (from goal sheets)
  const sheets = await prisma.goalSheet.findMany({
    where: { cycleId: activeCycle.id },
  });

  const statusCounts: Record<string, number> = {};
  sheets.forEach((s) => {
    statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
  });

  const byStatus = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));

  return { byThrustArea, byUoM, byStatus };
};

/**
 * Manager effectiveness: Check-in completion rates per L1 manager.
 */
export const getManagerEffectiveness = async () => {
  const managers = await prisma.user.findMany({
    where: { role: 'MANAGER' },
    include: {
      employees: {
        include: {
          goalSheets: {
            where: { cycle: { isActive: true } },
            select: { status: true },
          },
        },
      },
    },
  });

  return managers.map((manager) => {
    const totalEmployees = manager.employees.length;
    const submittedOrLocked = manager.employees.filter((e) =>
      e.goalSheets.some((s) => s.status === 'SUBMITTED' || s.status === 'LOCKED')
    ).length;
    const locked = manager.employees.filter((e) =>
      e.goalSheets.some((s) => s.status === 'LOCKED')
    ).length;

    return {
      managerId: manager.id,
      managerName: manager.name,
      department: manager.department,
      totalEmployees,
      goalsSubmitted: submittedOrLocked,
      goalsApproved: locked,
      submissionRate: totalEmployees > 0 ? Math.round((submittedOrLocked / totalEmployees) * 100) : 0,
      approvalRate: totalEmployees > 0 ? Math.round((locked / totalEmployees) * 100) : 0,
    };
  });
};

/**
 * Org-wide stats for admin dashboard.
 */
export const getOrgStats = async () => {
  const activeCycle = await prisma.cycle.findFirst({ where: { isActive: true } });
  if (!activeCycle) return null;

  const totalUsers = await prisma.user.count({ where: { role: 'EMPLOYEE' } });
  const totalSheets = await prisma.goalSheet.count({ where: { cycleId: activeCycle.id } });

  const statusCounts = await prisma.goalSheet.groupBy({
    by: ['status'],
    where: { cycleId: activeCycle.id },
    _count: { id: true },
  });

  const stats: Record<string, number> = {};
  statusCounts.forEach((s) => {
    stats[s.status] = s._count.id;
  });

  const pendingApprovals = await prisma.goalSheet.count({
    where: { cycleId: activeCycle.id, status: 'SUBMITTED' },
  });

  return {
    cycle: activeCycle,
    totalEmployees: totalUsers,
    totalSheets,
    statusBreakdown: stats,
    pendingApprovals,
    submissionRate: totalUsers > 0 ? Math.round((totalSheets / totalUsers) * 100) : 0,
  };
};
