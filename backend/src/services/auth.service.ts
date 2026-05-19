import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import prisma from '../prisma/client';
import { JwtPayload } from '../types';

/**
 * Authenticate user with email and password.
 * Returns access token and refresh token on success.
 */
export const loginWithCredentials = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new Error('INVALID_CREDENTIALS');
  }

  if (!user.passwordHash) {
    throw new Error('SSO_ONLY_ACCOUNT');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
    },
  };
};

/**
 * Refresh an expired access token using a valid refresh token.
 */
export const refreshAccessToken = async (refreshToken: string) => {
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as JwtPayload;
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }

    const accessToken = generateAccessToken(user);
    return { accessToken };
  } catch {
    throw new Error('INVALID_REFRESH_TOKEN');
  }
};

/**
 * Get current user profile from JWT payload.
 */
export const getCurrentUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      department: true,
      managerId: true,
      manager: { select: { id: true, name: true, email: true } },
      createdAt: true,
    },
  });

  if (!user) {
    throw new Error('USER_NOT_FOUND');
  }

  return user;
};

/**
 * Upsert a user from Azure AD SSO callback.
 * Creates the user if they don't exist, or updates their Azure AD info.
 */
export const upsertAzureAdUser = async (profile: {
  azureAdId: string;
  email: string;
  name: string;
  department?: string;
  managerId?: string;
}) => {
  const user = await prisma.user.upsert({
    where: { azureAdId: profile.azureAdId },
    update: {
      name: profile.name,
      department: profile.department,
    },
    create: {
      azureAdId: profile.azureAdId,
      email: profile.email,
      name: profile.name,
      department: profile.department,
      role: 'EMPLOYEE', // Default role; admin can change later
    },
  });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return { accessToken, refreshToken, user };
};

// ── Token Generators ──────────────────────────────

function generateAccessToken(user: { id: string; email: string; name: string; role: string }) {
  const options: SignOptions = { expiresIn: '7d' };
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET!,
    options
  );
}

function generateRefreshToken(user: { id: string; email: string; name: string; role: string }) {
  const options: SignOptions = { expiresIn: '30d' };
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_REFRESH_SECRET!,
    options
  );
}
