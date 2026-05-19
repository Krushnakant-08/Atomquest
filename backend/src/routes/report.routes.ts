import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import * as achievementController from '../controllers/achievement.controller';
import * as analyticsService from '../services/analytics.service';
import * as exportService from '../services/export.service';
import * as escalationService from '../services/escalation.service';

const router = Router();

router.use(authenticate);

// ── Active Cycle Info ────────────────────────
router.get('/active', achievementController.getActiveCycle);

// ── Analytics Endpoints (Phase 7) ────────────

/**
 * GET /api/reports/analytics/qoq-trends
 * Quarter-on-quarter achievement trend data.
 */
router.get('/analytics/qoq-trends', authorize('MANAGER', 'ADMIN'), async (req: Request, res: Response) => {
  try {
    const { userId, department } = req.query;
    const trends = await analyticsService.getQoQTrends({
      userId: userId as string,
      department: department as string,
    });
    res.json(trends);
  } catch (error) {
    console.error('Error fetching QoQ trends:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/reports/analytics/completion-heatmap
 * Manager × Quarter matrix of check-in completion rates.
 */
router.get('/analytics/completion-heatmap', authorize('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const heatmap = await analyticsService.getCompletionHeatmap();
    res.json(heatmap);
  } catch (error) {
    console.error('Error fetching heatmap:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/reports/analytics/goal-distribution
 * Goals by ThrustArea, UoM type, status.
 */
router.get('/analytics/goal-distribution', authorize('MANAGER', 'ADMIN'), async (_req: Request, res: Response) => {
  try {
    const distribution = await analyticsService.getGoalDistribution();
    res.json(distribution);
  } catch (error) {
    console.error('Error fetching distribution:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/reports/analytics/manager-effectiveness
 * Check-in completion rates per L1 manager.
 */
router.get('/analytics/manager-effectiveness', authorize('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const effectiveness = await analyticsService.getManagerEffectiveness();
    res.json(effectiveness);
  } catch (error) {
    console.error('Error fetching effectiveness:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/reports/analytics/org-stats
 * Org-wide statistics for admin dashboard.
 */
router.get('/analytics/org-stats', authorize('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const stats = await analyticsService.getOrgStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching org stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ── Export Endpoints ─────────────────────────

/**
 * GET /api/reports/export
 * Export achievement report as CSV.
 */
router.get('/export', authorize('MANAGER', 'ADMIN'), async (req: Request, res: Response) => {
  try {
    const { cycleId, type } = req.query;
    if (!cycleId) {
      res.status(400).json({ error: 'cycleId is required' });
      return;
    }

    let data: Record<string, any>[];
    if (type === 'summary') {
      data = await exportService.generateGoalSheetSummary(cycleId as string);
    } else {
      data = await exportService.generateAchievementReport(cycleId as string);
    }

    const csv = exportService.toCSV(data);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="atomquest_report_${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error generating export:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ── Escalation Endpoints ─────────────────────

/**
 * POST /api/reports/escalations/run
 * Manually trigger escalation checks (admin only).
 */
router.post('/escalations/run', authorize('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const results = await escalationService.runEscalations();
    res.json({ message: 'Escalation check complete', results });
  } catch (error) {
    console.error('Error running escalations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
