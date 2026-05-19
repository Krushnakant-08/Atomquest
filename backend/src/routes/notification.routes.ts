import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { getUserNotifications, markNotificationRead, markAllNotificationsRead } from '../utils/notification';

const router = Router();

router.use(authenticate);

/**
 * GET /api/notifications
 * Get current user's notifications.
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await getUserNotifications(req.user!.userId, unreadOnly);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Mark a notification as read.
 */
router.put('/:id/read', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    await markNotificationRead(id, req.user!.userId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read.
 */
router.put('/read-all', async (req: Request, res: Response) => {
  try {
    await markAllNotificationsRead(req.user!.userId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
