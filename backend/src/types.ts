import { Role } from '@prisma/client';

// Extend Express Request to include authenticated user info
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export interface JwtPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  iat?: number;
  exp?: number;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface CreateGoalBody {
  thrustAreaId: string;
  title: string;
  description?: string;
  uomType: string;
  target: number;
  targetDate?: string;
  weightage: number;
  isShared?: boolean;
}

export interface UpdateGoalBody {
  thrustAreaId?: string;
  title?: string;
  description?: string;
  uomType?: string;
  target?: number;
  targetDate?: string;
  weightage?: number;
}

export interface InlineEditBody {
  target?: number;
  weightage?: number;
}

export interface SharedGoalPushBody {
  sourceGoalId: string;
  targetEmployeeIds: string[];
}

export interface AchievementUpdateBody {
  actualValue?: number;
  actualDate?: string;
  status: string;
}

export interface CheckInBody {
  employeeId: string;
  period: string;
  comment: string;
}
