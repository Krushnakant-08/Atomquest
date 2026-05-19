import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

/**
 * POST /api/auth/login
 * Authenticate with email + password, returns JWT tokens.
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const result = await authService.loginWithCredentials(email, password);
    res.json(result);
  } catch (error: any) {
    if (error.message === 'INVALID_CREDENTIALS') {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    if (error.message === 'SSO_ONLY_ACCOUNT') {
      res.status(400).json({ error: 'This account uses SSO login. Please sign in with Microsoft.' });
      return;
    }
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * POST /api/auth/refresh
 * Refresh an expired access token.
 */
export const refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token is required' });
      return;
    }

    const result = await authService.refreshAccessToken(refreshToken);
    res.json(result);
  } catch (error: any) {
    if (error.message === 'INVALID_REFRESH_TOKEN') {
      res.status(401).json({ error: 'Invalid or expired refresh token' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /api/auth/me
 * Get current authenticated user profile.
 */
export const me = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await authService.getCurrentUser(req.user!.userId);
    res.json(user);
  } catch (error: any) {
    if (error.message === 'USER_NOT_FOUND') {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /api/auth/azure/login
 * Redirect to Microsoft Azure AD login page.
 */
export const azureLogin = async (_req: Request, res: Response): Promise<void> => {
  const tenantId = process.env.AZURE_AD_TENANT_ID;
  const clientId = process.env.AZURE_AD_CLIENT_ID;
  const redirectUri = encodeURIComponent(process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:5000/api/auth/azure/callback');

  const authUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?` +
    `client_id=${clientId}` +
    `&response_type=code` +
    `&redirect_uri=${redirectUri}` +
    `&scope=openid%20profile%20email%20User.Read` +
    `&response_mode=query`;

  res.redirect(authUrl);
};

/**
 * GET /api/auth/azure/callback
 * Handle Azure AD SSO callback — exchange code for tokens, upsert user, issue JWT.
 */
export const azureCallback = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code } = req.query;

    if (!code) {
      res.status(400).json({ error: 'Authorization code is required' });
      return;
    }

    // Exchange code for tokens with Azure AD
    const tokenResponse = await fetch(
      `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.AZURE_AD_CLIENT_ID!,
          client_secret: process.env.AZURE_AD_CLIENT_SECRET!,
          code: code as string,
          redirect_uri: process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:5000/api/auth/azure/callback',
          grant_type: 'authorization_code',
          scope: 'openid profile email User.Read',
        }),
      }
    );

    const tokenData = await tokenResponse.json() as any;

    if (!tokenData.access_token) {
      res.status(400).json({ error: 'Failed to exchange code for tokens' });
      return;
    }

    // Fetch user profile from Microsoft Graph
    const profileResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = await profileResponse.json() as any;

    // Upsert user in our database
    const result = await authService.upsertAzureAdUser({
      azureAdId: profile.id,
      email: profile.mail || profile.userPrincipalName,
      name: profile.displayName,
      department: profile.department,
    });

    // Redirect to frontend with tokens
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(
      `${frontendUrl}/auth/callback?accessToken=${result.accessToken}&refreshToken=${result.refreshToken}`
    );
  } catch (error) {
    console.error('Azure AD callback error:', error);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/login?error=sso_failed`);
  }
};
