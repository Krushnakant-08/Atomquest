'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Microsoft as MicrosoftIcon,
  East as ArrowIcon,
} from '@mui/icons-material';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      switch (user.role) {
        case 'ADMIN': router.push('/admin/dashboard'); break;
        case 'MANAGER': router.push('/manager/dashboard'); break;
        default: router.push('/employee/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSSO = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/auth/azure/login`;
  };

  const fillCreds = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' },
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Left Panel — Brand */}
      <Box
        className="mesh-bg-1"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          p: 8,
          overflow: 'hidden',
        }}
      >
        {/* Geometric decoration */}
        <Box sx={{
          position: 'absolute', top: 60, right: 80,
          width: 200, height: 200,
          border: '1px solid rgba(0, 240, 255, 0.06)',
          borderRadius: '50%',
          animation: 'glow-pulse 4s ease-in-out infinite',
        }} />
        <Box sx={{
          position: 'absolute', bottom: 120, left: 60,
          width: 120, height: 120,
          border: '1px solid rgba(255, 60, 172, 0.06)',
          transform: 'rotate(45deg)',
        }} />
        <Box sx={{
          position: 'absolute', top: '50%', right: -100,
          width: 300, height: 1,
          background: 'linear-gradient(90deg, rgba(0, 240, 255, 0.15), transparent)',
        }} />

        <Box className="animate-fade-up stagger-1">
          <Typography
            className="label"
            sx={{ mb: 3, color: '#00F0FF', letterSpacing: '0.15em' }}
          >
            ATOMQUEST HACKATHON 1.0
          </Typography>
        </Box>

        <Box className="animate-fade-up stagger-2">
          <Typography
            variant="h2"
            sx={{
              fontFamily: '"Sora", sans-serif',
              fontWeight: 800,
              fontSize: { md: '2.8rem', lg: '3.4rem' },
              lineHeight: 1.1,
              mb: 3,
            }}
          >
            Goal Setting
            <br />
            <Box component="span" className="gradient-text">
              & Tracking
            </Box>
            <br />
            Portal
          </Typography>
        </Box>

        <Box className="animate-fade-up stagger-3">
          <Typography
            variant="body1"
            sx={{
              color: 'text.secondary',
              maxWidth: 420,
              lineHeight: 1.8,
              fontSize: '0.95rem',
            }}
          >
            Set quarterly goals, track achievements in real-time,
            and drive performance with data-driven check-ins across your organization.
          </Typography>
        </Box>

        {/* Stats row */}
        <Box
          className="animate-fade-up stagger-4"
          sx={{
            display: 'flex',
            gap: 5,
            mt: 6,
            pt: 4,
            borderTop: '1px solid rgba(107, 122, 141, 0.08)',
          }}
        >
          {[
            { value: '4', label: 'UoM Types' },
            { value: '8', label: 'Max Goals' },
            { value: '4', label: 'Quarters' },
          ].map((stat) => (
            <Box key={stat.label}>
              <Typography
                className="data-value"
                sx={{ fontSize: '2rem', color: '#00F0FF', lineHeight: 1 }}
              >
                {stat.value}
              </Typography>
              <Typography className="label" sx={{ mt: 0.5 }}>
                {stat.label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Right Panel — Login Form */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, sm: 5 },
          position: 'relative',
          borderLeft: { md: '1px solid rgba(107, 122, 141, 0.06)' },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 380 }}>
          {/* Mobile logo */}
          <Box sx={{ display: { md: 'none' }, mb: 5, textAlign: 'center' }}>
            <Box
              sx={{
                width: 48, height: 48, borderRadius: 2, mx: 'auto', mb: 2,
                background: 'linear-gradient(135deg, #00F0FF 0%, #FF3CAC 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.4rem',
              }}
            >
              ⚡
            </Box>
            <Typography variant="h5" sx={{ fontFamily: '"Sora"', fontWeight: 800 }}>
              AtomQuest
            </Typography>
          </Box>

          <Box className="animate-fade-up stagger-2">
            <Typography className="label" sx={{ mb: 1.5 }}>
              SIGN IN
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
              Welcome back
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              Enter your credentials to access the portal
            </Typography>
          </Box>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 3, borderRadius: 2,
                background: 'rgba(255, 23, 68, 0.08)',
                border: '1px solid rgba(255, 23, 68, 0.15)',
                '& .MuiAlert-icon': { color: '#FF1744' },
              }}
            >
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Box className="animate-fade-up stagger-3">
              <TextField
                id="login-email"
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                sx={{ mb: 2.5 }}
                autoComplete="email"
                autoFocus
              />
            </Box>

            <Box className="animate-fade-up stagger-4">
              <TextField
                id="login-password"
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                sx={{ mb: 3.5 }}
                autoComplete="current-password"
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          size="small"
                          sx={{ color: 'text.secondary' }}
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>

            <Box className="animate-fade-up stagger-5">
              <Button
                id="login-submit"
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                endIcon={!loading && <ArrowIcon />}
                sx={{ mb: 2, py: 1.5 }}
              >
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
              </Button>
            </Box>
          </form>

          <Box className="animate-fade-up stagger-6">
            <Divider sx={{ my: 2.5 }}>
              <Typography
                className="label"
                sx={{ fontSize: '0.62rem', px: 1 }}
              >
                OR CONTINUE WITH
              </Typography>
            </Divider>

            <Button
              id="login-sso"
              fullWidth
              variant="outlined"
              size="large"
              onClick={handleSSO}
              startIcon={<MicrosoftIcon />}
              sx={{ py: 1.3 }}
            >
              Microsoft SSO
            </Button>
          </Box>

          {/* Demo credentials */}
          <Box
            className="animate-fade-up stagger-7"
            sx={{
              mt: 4, p: 2.5, borderRadius: 2,
              background: 'rgba(0, 240, 255, 0.02)',
              border: '1px solid rgba(0, 240, 255, 0.06)',
            }}
          >
            <Typography className="label" sx={{ mb: 1.5, color: '#00F0FF' }}>
              DEMO ACCESS
            </Typography>
            {[
              { role: 'Admin', email: 'admin@demo.com', pass: 'admin123', color: '#FF3CAC' },
              { role: 'Manager', email: 'manager@demo.com', pass: 'manager123', color: '#FFAB00' },
              { role: 'Employee', email: 'employee@demo.com', pass: 'employee123', color: '#00F0FF' },
            ].map((cred) => (
              <Box
                key={cred.role}
                onClick={() => fillCreds(cred.email, cred.pass)}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 1.5,
                  cursor: 'pointer', p: 1, borderRadius: 1.5,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    background: 'rgba(0, 240, 255, 0.04)',
                    transform: 'translateX(4px)',
                  },
                }}
              >
                <Box sx={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: cred.color, flexShrink: 0,
                }} />
                <Typography
                  className="mono"
                  sx={{ fontSize: '0.72rem', fontWeight: 600, minWidth: 56, color: cred.color }}
                >
                  {cred.role}
                </Typography>
                <Typography
                  className="mono"
                  sx={{ fontSize: '0.7rem', color: 'text.secondary' }}
                >
                  {cred.email}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
