'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Box, CircularProgress, Typography } from '@mui/material';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    switch (user.role) {
      case 'ADMIN':
        router.replace('/admin/dashboard');
        break;
      case 'MANAGER':
        router.replace('/manager/dashboard');
        break;
      default:
        router.replace('/employee/dashboard');
    }
  }, [user, loading, router]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <CircularProgress sx={{ color: '#6C63FF' }} />
      <Typography variant="body2" color="text.secondary">
        Loading AtomQuest...
      </Typography>
    </Box>
  );
}
