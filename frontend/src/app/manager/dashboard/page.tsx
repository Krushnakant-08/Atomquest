'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { goalAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, Chip, Button, Alert,
  LinearProgress, Skeleton,
} from '@mui/material';
import {
  East as ArrowIcon, CheckCircle, HourglassTop, Edit,
} from '@mui/icons-material';

const STATUS_CONFIG: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  DRAFT: { color: '#6B7A8D', icon: <Edit fontSize="small" />, label: 'Draft' },
  SUBMITTED: { color: '#FFAB00', icon: <HourglassTop fontSize="small" />, label: 'Pending Review' },
  LOCKED: { color: '#00F0FF', icon: <CheckCircle fontSize="small" />, label: 'Approved & Locked' },
  RETURNED: { color: '#FF1744', icon: <Edit fontSize="small" />, label: 'Returned' },
};

export default function ManagerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [sheets, setSheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role !== 'MANAGER' && user.role !== 'ADMIN') {
      router.replace('/employee/dashboard'); return;
    }
    goalAPI.getTeamSheets()
      .then(({ data }) => setSheets(data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load team data'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={120} sx={{ borderRadius: 3, bgcolor: 'rgba(107,122,141,0.06)' }} />
          ))}
        </Box>
      </DashboardLayout>
    );
  }

  const pending = sheets.filter((s) => s.status === 'SUBMITTED');
  const locked = sheets.filter((s) => s.status === 'LOCKED');
  const drafts = sheets.filter((s) => s.status === 'DRAFT' || s.status === 'RETURNED');

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>MANAGER DASHBOARD</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          Team <Box component="span" sx={{ color: '#FFAB00' }}>Overview</Box>
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

      {/* Stats */}
      <Box className="animate-fade-up stagger-2" sx={{
        display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 4,
      }}>
        {[
          { label: 'PENDING REVIEW', value: pending.length, color: '#FFAB00' },
          { label: 'APPROVED', value: locked.length, color: '#00F0FF' },
          { label: 'IN PROGRESS', value: drafts.length, color: '#6B7A8D' },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography className="label" sx={{ fontSize: '0.6rem', mb: 1 }}>{stat.label}</Typography>
              <Typography className="data-value" sx={{ fontSize: '2.2rem', color: stat.color, lineHeight: 1 }}>
                {stat.value}
              </Typography>
            </CardContent>
            <Box sx={{ height: 2, background: `linear-gradient(90deg, ${stat.color}40, transparent)` }} />
          </Card>
        ))}
      </Box>

      {/* Pending Approvals */}
      {pending.length > 0 && (
        <Box className="animate-fade-up stagger-3" sx={{ mb: 4 }}>
          <Typography className="label" sx={{ mb: 2, color: '#FFAB00' }}>⚡ REQUIRES YOUR ACTION</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {pending.map((sheet: any) => (
              <Card key={sheet.id} sx={{ borderLeft: '3px solid #FFAB00', cursor: 'pointer', '&:hover': { borderLeftWidth: 4 } }}
                onClick={() => router.push(`/manager/approve/${sheet.id}`)}>
                <CardContent sx={{ p: 2.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{sheet.user?.name}</Typography>
                      <Typography className="mono" sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
                        {sheet.user?.email} • {sheet.user?.department} • {sheet.goals?.length} goals
                      </Typography>
                    </Box>
                    <Button variant="contained" size="small" endIcon={<ArrowIcon />}
                      sx={{ background: 'linear-gradient(135deg, #FFAB00 0%, #CC8900 100%)', color: '#07080C' }}>
                      Review
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      {/* All Team Members */}
      <Box className="animate-fade-up stagger-4">
        <Typography className="label" sx={{ mb: 2 }}>ALL TEAM MEMBERS</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {sheets.map((sheet: any) => {
            const cfg = STATUS_CONFIG[sheet.status] || STATUS_CONFIG.DRAFT;
            const goalCount = sheet.goals?.length || 0;
            const avgScore = goalCount > 0
              ? sheet.goals.reduce((sum: number, g: any) => {
                  const a = g.achievements?.[g.achievements.length - 1];
                  return sum + (a?.progressScore || 0);
                }, 0) / goalCount
              : 0;

            return (
              <Card key={sheet.id} sx={{ cursor: sheet.status === 'SUBMITTED' ? 'pointer' : 'default' }}
                onClick={() => sheet.status === 'SUBMITTED' && router.push(`/manager/approve/${sheet.id}`)}>
                <CardContent sx={{ p: 2.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{
                      width: 40, height: 40, borderRadius: 2, display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      background: `${cfg.color}10`, color: cfg.color,
                    }}>
                      {cfg.icon}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{sheet.user?.name}</Typography>
                      <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                        {sheet.user?.department} • {goalCount} goals
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Chip
                        label={cfg.label}
                        size="small"
                        sx={{
                          fontFamily: '"JetBrains Mono"', fontWeight: 700, fontSize: '0.6rem',
                          background: `${cfg.color}10`, color: cfg.color,
                          border: `1px solid ${cfg.color}20`,
                        }}
                      />
                      {avgScore > 0 && (
                        <Typography className="mono" sx={{ fontSize: '0.7rem', color: avgScore >= 80 ? '#00E676' : '#FFAB00', mt: 0.5 }}>
                          Avg: {avgScore.toFixed(0)}%
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Box>
    </DashboardLayout>
  );
}
