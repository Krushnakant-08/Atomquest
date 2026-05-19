import prisma from '../prisma/client';
import { NotificationType } from '@prisma/client';

/**
 * Create an in-app notification for a user.
 */
export const createNotification = async (
  userId: string,
  type: NotificationType | string,
  message: string,
  deepLink?: string
) => {
  try {
    await prisma.notification.create({
      data: {
        userId,
        type: type as NotificationType,
        message,
        deepLink,
      },
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
    // Don't throw — notifications should not block primary operations
  }
};

/**
 * Get all notifications for a user, ordered by most recent.
 */
export const getUserNotifications = async (userId: string, onlyUnread = false) => {
  return prisma.notification.findMany({
    where: {
      userId,
      ...(onlyUnread ? { isRead: false } : {}),
    },
    orderBy: { sentAt: 'desc' },
    take: 50,
  });
};

/**
 * Mark a notification as read.
 */
export const markNotificationRead = async (notificationId: string, userId: string) => {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true },
  });
};

/**
 * Mark all notifications as read for a user.
 */
export const markAllNotificationsRead = async (userId: string) => {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
};
