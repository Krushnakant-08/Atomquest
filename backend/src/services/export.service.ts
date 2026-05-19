import prisma from '../prisma/client';

// ──────────────────────────────────────────────
// Export Service (Phase 7)
// ──────────────────────────────────────────────

/**
 * Generate achievement report data for a given cycle.
 * Returns flat array suitable for CSV/Excel export.
 */
export const generateAchievementReport = async (cycleId: string) => {
  const data = await prisma.achievement.findMany({
    where: { goal: { goalSheet: { cycleId } } },
    include: {
      goal: {
        include: {
          goalSheet: { include: { user: true } },
          thrustArea: true,
        },
      },
    },
    orderBy: [
      { goal: { goalSheet: { user: { name: 'asc' } } } },
      { period: 'asc' },
    ],
  });

  return data.map((a) => ({
    Employee: a.goal.goalSheet.user.name,
    Email: a.goal.goalSheet.user.email,
    Department: a.goal.goalSheet.user.department || 'N/A',
    ThrustArea: a.goal.thrustArea.name,
    GoalTitle: a.goal.title,
    UoM: a.goal.uomType,
    Target: a.goal.target,
    Actual: a.actualValue ?? 'N/A',
    Period: a.period,
    Status: a.status,
    ProgressScore: a.progressScore !== null ? `${a.progressScore.toFixed(1)}%` : 'N/A',
  }));
};

/**
 * Generate goal sheet summary for a cycle.
 */
export const generateGoalSheetSummary = async (cycleId: string) => {
  const sheets = await prisma.goalSheet.findMany({
    where: { cycleId },
    include: {
      user: true,
      goals: {
        include: { thrustArea: true, achievements: true },
      },
    },
    orderBy: { user: { name: 'asc' } },
  });

  return sheets.map((sheet) => ({
    Employee: sheet.user.name,
    Email: sheet.user.email,
    Department: sheet.user.department || 'N/A',
    Status: sheet.status,
    GoalCount: sheet.goals.length,
    SubmittedAt: sheet.submittedAt?.toISOString() || 'N/A',
    ApprovedAt: sheet.approvedAt?.toISOString() || 'N/A',
    Goals: sheet.goals.map((g) => g.title).join('; '),
  }));
};

/**
 * Convert report data to CSV string.
 */
export const toCSV = (data: Record<string, any>[]): string => {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = String(row[h] ?? '');
      // Escape CSV values with commas or quotes
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(',')
  );

  return [headers.join(','), ...rows].join('\n');
};
