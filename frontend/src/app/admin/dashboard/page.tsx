'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { reportAPI, adminAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, Chip, Skeleton, Alert, Button,
  LinearProgress,
} from '@mui/material';
import {
  People, TrackChanges, HourglassTop, CheckCircle,
  East as ArrowIcon, Warning,
} from '@mui/icons-material';

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role !== 'ADMIN') { router.replace(`/${user.role.toLowerCase()}/dashboard`); return; }

    reportAPI.getOrgStats()
      .then(({ data }) => setStats(data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rounded" height={130} sx={{ borderRadius: 3, bgcolor: 'rgba(107,122,141,0.06)' }} />
          ))}
        </Box>
      </DashboardLayout>
    );
  }

  const statusBreakdown = stats?.statusBreakdown || {};

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>ADMIN CONTROL CENTER</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          Organization <Box component="span" sx={{ color: '#FF3CAC' }}>Overview</Box>
        </Typography>
        {stats?.cycle && (
          <Typography className="mono" sx={{ fontSize: '0.78rem', color: 'text.secondary', mt: 0.5 }}>
            FY {stats.cycle.year} — Active Cycle
          </Typography>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

      {/* Key Metrics */}
      <Box className="animate-fade-up stagger-2" sx={{
        display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 4,
      }}>
        {[
          { icon: <People />, label: 'EMPLOYEES', value: stats?.totalEmployees || 0, color: '#00F0FF' },
          { icon: <TrackChanges />, label: 'GOAL SHEETS', value: stats?.totalSheets || 0, color: '#FF3CAC' },
          { icon: <HourglassTop />, label: 'PENDING', value: stats?.pendingApprovals || 0, color: '#FFAB00' },
          { icon: <CheckCircle />, label: 'SUBMISSION', value: `${stats?.submissionRate || 0}%`, color: '#00E676' },
        ].map((metric, i) => (
          <Card key={metric.label} className={`animate-fade-up stagger-${i + 3}`}>
            <CardContent sx={{ p: 2.5, position: 'relative', overflow: 'hidden' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography className="label" sx={{ fontSize: '0.58rem' }}>{metric.label}</Typography>
                <Box sx={{ color: metric.color, opacity: 0.4, '& svg': { fontSize: '1rem' } }}>{metric.icon}</Box>
              </Box>
              <Typography className="data-value" sx={{ fontSize: '2rem', color: metric.color, lineHeight: 1 }}>
                {metric.value}
              </Typography>
            </CardContent>
            <Box sx={{ height: 2, background: `linear-gradient(90deg, ${metric.color}40, transparent)` }} />
          </Card>
        ))}
      </Box>

      {/* Status Breakdown */}
      <Box className="animate-fade-up stagger-5" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 2 }}>STATUS BREAKDOWN</Typography>
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', gap: 0.5, height: 12, borderRadius: 1.5, overflow: 'hidden', mb: 2 }}>
              {[
                { status: 'LOCKED', color: '#00F0FF' },
                { status: 'SUBMITTED', color: '#FFAB00' },
                { status: 'DRAFT', color: '#6B7A8D' },
                { status: 'RETURNED', color: '#FF1744' },
              ].map((s) => {
                const count = statusBreakdown[s.status] || 0;
                const total = stats?.totalSheets || 1;
                const pct = (count / total) * 100;
                return pct > 0 ? (
                  <Box key={s.status} sx={{ width: `${pct}%`, background: s.color, borderRadius: 0.5, transition: 'width 0.5s ease' }} />
                ) : null;
              })}
            </Box>
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
              {[
                { status: 'LOCKED', color: '#00F0FF', label: 'Approved' },
                { status: 'SUBMITTED', color: '#FFAB00', label: 'Pending' },
                { status: 'DRAFT', color: '#6B7A8D', label: 'Draft' },
                { status: 'RETURNED', color: '#FF1744', label: 'Returned' },
              ].map((s) => (
                <Box key={s.status} sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
                  <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                    {s.label}: {statusBreakdown[s.status] || 0}
                  </Typography>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Quick Actions */}
      <Box className="animate-fade-up stagger-6">
        <Typography className="label" sx={{ mb: 2 }}>QUICK ACTIONS</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[
            { label: 'Manage Cycles', desc: 'Create & activate goal cycles', path: '/admin/cycles', color: '#00F0FF' },
            { label: 'User Management', desc: 'Add users, assign roles', path: '/admin/users', color: '#FF3CAC' },
            { label: 'Audit Log', desc: 'Track all changes', path: '/admin/audit-log', color: '#FFAB00' },
            { label: 'Escalations', desc: 'Configure auto-alerts', path: '/admin/escalations', color: '#FF1744' },
            { label: 'Analytics', desc: 'Charts & reports', path: '/admin/analytics', color: '#00E676' },
            { label: 'Run Escalations', desc: 'Trigger escalation check now', action: async () => {
              try { await reportAPI.runEscalations(); alert('Escalation check completed'); } catch { alert('Failed'); }
            }, color: '#A855F7' },
          ].map((item) => (
            <Card key={item.label} sx={{ cursor: 'pointer', '&:hover': { borderColor: `${item.color}20` } }}
              onClick={() => item.path ? router.push(item.path) : item.action?.()}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', mb: 0.3 }}>{item.label}</Typography>
                    <Typography className="mono" sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>{item.desc}</Typography>
                  </Box>
                  <ArrowIcon sx={{ color: item.color, opacity: 0.5 }} />
                </Box>
              </CardContent>
              <Box sx={{ height: 2, background: `linear-gradient(90deg, ${item.color}30, transparent)` }} />
            </Card>
          ))}
        </Box>
      </Box>
    </DashboardLayout>
  );
}
