import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import prisma from '../prisma/client';
import bcrypt from 'bcryptjs';
import { getAuditLogs } from '../utils/audit';

const router = Router();

// All admin routes require authentication + ADMIN role
router.use(authenticate);
router.use(authorize('ADMIN'));

// ──────────────────────────────────────────────
// Cycle Management
// ──────────────────────────────────────────────

/**
 * GET /api/admin/cycles
 * List all cycles.
 */
router.get('/cycles', async (_req: Request, res: Response) => {
  try {
    const cycles = await prisma.cycle.findMany({ orderBy: { year: 'desc' } });
    res.json(cycles);
  } catch (error) {
    console.error('Error fetching cycles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/cycles
 * Create a new goal cycle.
 */
router.post('/cycles', async (req: Request, res: Response) => {
  try {
    const { year, goalOpenDate, q1OpenDate, q2OpenDate, q3OpenDate, q4OpenDate } = req.body;

    // Deactivate all existing cycles
    await prisma.cycle.updateMany({ data: { isActive: false } });

    const cycle = await prisma.cycle.create({
      data: {
        year,
        goalOpenDate: new Date(goalOpenDate),
        q1OpenDate: new Date(q1OpenDate),
        q2OpenDate: new Date(q2OpenDate),
        q3OpenDate: new Date(q3OpenDate),
        q4OpenDate: new Date(q4OpenDate),
        isActive: true,
      },
    });

    res.status(201).json(cycle);
  } catch (error) {
    console.error('Error creating cycle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/cycles/:id/activate
 * Activate a specific cycle (deactivates all others).
 */
router.put('/cycles/:id/activate', async (req: Request, res: Response) => {
  try {
    await prisma.cycle.updateMany({ data: { isActive: false } });
    const id = req.params.id as string;
    const cycle = await prisma.cycle.update({
      where: { id },
      data: { isActive: true },
    });
    res.json(cycle);
  } catch (error) {
    console.error('Error activating cycle:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ──────────────────────────────────────────────
// User Management
// ──────────────────────────────────────────────

/**
 * GET /api/admin/users
 * List all users with manager info.
 */
router.get('/users', async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        department: true,
        managerId: true,
        manager: { select: { id: true, name: true } },
        createdAt: true,
      },
      orderBy: { name: 'asc' },
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/users
 * Create a new user.
 */
router.post('/users', async (req: Request, res: Response) => {
  try {
    const { email, name, role, department, managerId, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ error: 'User with this email already exists' });
      return;
    }

    const passwordHash = password ? await bcrypt.hash(password, 12) : null;

    const user = await prisma.user.create({
      data: { email, name, role, department, managerId, passwordHash },
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/users/:id
 * Update user role, department, or manager.
 */
router.put('/users/:id', async (req: Request, res: Response) => {
  try {
    const { role, department, managerId, name } = req.body;
    const id = req.params.id as string;
    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(role && { role }),
        ...(department !== undefined && { department }),
        ...(managerId !== undefined && { managerId }),
        ...(name && { name }),
      },
    });
    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ──────────────────────────────────────────────
// Thrust Areas
// ──────────────────────────────────────────────

/**
 * GET /api/admin/thrust-areas
 * List all thrust areas.
 */
router.get('/thrust-areas', async (_req: Request, res: Response) => {
  try {
    const areas = await prisma.thrustArea.findMany({ orderBy: { name: 'asc' } });
    res.json(areas);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/thrust-areas
 * Create a new thrust area.
 */
router.post('/thrust-areas', async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const area = await prisma.thrustArea.create({ data: { name } });
    res.status(201).json(area);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Thrust area with this name already exists' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ──────────────────────────────────────────────
// Audit Logs
// ──────────────────────────────────────────────

/**
 * GET /api/admin/audit-logs
 * View audit logs with optional filters.
 */
router.get('/audit-logs', async (req: Request, res: Response) => {
  try {
    const { entityType, entityId, userId, action, limit, offset } = req.query;
    const logs = await getAuditLogs({
      entityType: entityType as string,
      entityId: entityId as string,
      userId: userId as string,
      action: action as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ──────────────────────────────────────────────
// Escalation Rules
// ──────────────────────────────────────────────

/**
 * GET /api/admin/escalations/rules
 * List all escalation rules.
 */
router.get('/escalations/rules', async (_req: Request, res: Response) => {
  try {
    const rules = await prisma.escalationRule.findMany();
    res.json(rules);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/escalations/rules
 * Create an escalation rule.
 */
router.post('/escalations/rules', async (req: Request, res: Response) => {
  try {
    const rule = await prisma.escalationRule.create({ data: req.body });
    res.status(201).json(rule);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/escalations/rules/:id
 * Update an escalation rule.
 */
router.put('/escalations/rules/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const rule = await prisma.escalationRule.update({
      where: { id },
      data: req.body,
    });
    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
