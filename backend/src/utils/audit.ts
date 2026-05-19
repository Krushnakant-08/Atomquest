import prisma from '../prisma/client';

/**
 * Create an audit log entry tracking changes to entities.
 */
export const createAuditLog = async (
  userId: string,
  entityType: string,
  entityId: string,
  action: string,
  fieldChanged?: string,
  oldValue?: string,
  newValue?: string
) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        entityType,
        entityId,
        action,
        fieldChanged,
        oldValue,
        newValue,
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw — audit logging should not block primary operations
  }
};

/**
 * Get audit logs with optional filters.
 */
export const getAuditLogs = async (filters?: {
  entityType?: string;
  entityId?: string;
  userId?: string;
  action?: string;
  limit?: number;
  offset?: number;
}) => {
  return prisma.auditLog.findMany({
    where: {
      ...(filters?.entityType && { entityType: filters.entityType }),
      ...(filters?.entityId && { entityId: filters.entityId }),
      ...(filters?.userId && { userId: filters.userId }),
      ...(filters?.action && { action: filters.action }),
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { timestamp: 'desc' },
    take: filters?.limit || 100,
    skip: filters?.offset || 0,
  });
};
