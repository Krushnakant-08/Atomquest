import { Goal, Achievement, UoMType } from '@prisma/client';

/**
 * Compute the progress score for a goal based on its UoM type and actual achievement.
 *
 * Score semantics (NOT a rating — purely a computed progress indicator):
 * - NUMERIC_MIN: Higher actual is better (e.g. Sales Revenue)
 * - NUMERIC_MAX: Lower actual is better (e.g. TAT, Defect Rate)
 * - TIMELINE: On-time or early = 100%, penalty per day late
 * - ZERO_BASED: Zero actual = 100% (e.g. Safety incidents)
 */
export const computeProgressScore = (
  goal: { uomType: UoMType; target: number; targetDate: Date | null },
  achievement: { actualValue: number | null; actualDate: Date | null }
): number => {
  switch (goal.uomType) {
    // Higher is better (e.g. Sales Revenue: actual/target * 100)
    case 'NUMERIC_MIN': {
      if (achievement.actualValue === null || achievement.actualValue === undefined) return 0;
      if (goal.target === 0) return achievement.actualValue > 0 ? 100 : 0;
      return Math.min((achievement.actualValue / goal.target) * 100, 100);
    }

    // Lower is better (e.g. TAT, Cost: target/actual * 100)
    case 'NUMERIC_MAX': {
      if (achievement.actualValue === null || achievement.actualValue === undefined) return 0;
      if (achievement.actualValue === 0) return 100;
      return Math.min((goal.target / achievement.actualValue) * 100, 100);
    }

    // Date-based completion
    case 'TIMELINE': {
      if (!achievement.actualDate || !goal.targetDate) return 0;
      const actual = new Date(achievement.actualDate);
      const target = new Date(goal.targetDate);
      if (actual <= target) return 100;
      // Penalty: -5% per day late, floored at 0
      const daysLate = Math.ceil((actual.getTime() - target.getTime()) / 86400000);
      return Math.max(0, 100 - daysLate * 5);
    }

    // Zero = 100% success (e.g. Safety incidents, defects)
    case 'ZERO_BASED': {
      if (achievement.actualValue === null || achievement.actualValue === undefined) return 0;
      return achievement.actualValue === 0 ? 100 : 0;
    }

    default:
      return 0;
  }
};

/**
 * Compute a weighted overall score for a set of goals.
 * Each goal's progress score is weighted by its weightage percentage.
 */
export const computeOverallScore = (
  goals: Array<{
    weightage: number;
    uomType: UoMType;
    target: number;
    targetDate: Date | null;
    achievements: Array<{ actualValue: number | null; actualDate: Date | null; period: string }>;
  }>,
  period: string
): number => {
  let totalWeightedScore = 0;
  let totalWeightage = 0;

  for (const goal of goals) {
    const achievement = goal.achievements.find((a) => a.period === period);
    if (!achievement) continue;

    const score = computeProgressScore(goal, achievement);
    totalWeightedScore += score * (goal.weightage / 100);
    totalWeightage += goal.weightage;
  }

  if (totalWeightage === 0) return 0;
  return Math.round((totalWeightedScore / (totalWeightage / 100)) * 100) / 100;
};
