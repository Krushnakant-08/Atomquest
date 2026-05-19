'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { goalAPI, reportAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, Chip, LinearProgress,
  Button, Skeleton, Alert,
} from '@mui/material';
import {
  TrackChanges, TrendingUp, Schedule, CheckCircle,
  East as ArrowIcon,
} from '@mui/icons-material';

const STATUS_COLORS: Record<string, string> = {
  DRAFT: '#6B7A8D', SUBMITTED: '#FFAB00', APPROVED: '#00F0FF',
  LOCKED: '#00F0FF', RETURNED: '#FF1744',
};

export default function EmployeeDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [sheet, setSheet] = useState<any>(null);
  const [cycleInfo, setCycleInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role !== 'EMPLOYEE') { router.replace(`/${user.role.toLowerCase()}/dashboard`); return; }

    Promise.all([
      goalAPI.getMySheet(),
      reportAPI.getActiveCycle().catch(() => ({ data: null })),
    ])
      .then(([sheetRes, cycleRes]) => {
        setSheet(sheetRes.data);
        setCycleInfo(cycleRes.data);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load data'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={140} sx={{ borderRadius: 3, bgcolor: 'rgba(107,122,141,0.06)' }} />
          ))}
        </Box>
      </DashboardLayout>
    );
  }

  const goals = sheet?.goals || [];
  const totalWeight = goals.reduce((s: number, g: any) => s + g.weightage, 0);
  const statusColor = STATUS_COLORS[sheet?.status] || '#6B7A8D';

  // Compute average progress from latest achievements
  const avgProgress = goals.length > 0
    ? goals.reduce((sum: number, g: any) => {
        const latest = g.achievements?.[g.achievements.length - 1];
        return sum + (latest?.progressScore || 0);
      }, 0) / goals.length
    : 0;

  return (
    <DashboardLayout>
      {/* Header */}
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>EMPLOYEE DASHBOARD</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          Welcome, <Box component="span" sx={{ color: '#00F0FF' }}>{user?.name?.split(' ')[0]}</Box>
        </Typography>
        {cycleInfo?.cycle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            FY {cycleInfo.cycle.year} – {cycleInfo.currentPeriod ? `${cycleInfo.currentPeriod} Window Open` : 'Goal Setting Phase'}
          </Typography>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

      {/* Stats Row */}
      <Box
        className="animate-fade-up stagger-2"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 4,
        }}
      >
        {[
          { icon: <TrackChanges />, label: 'GOALS', value: goals.length, sub: 'of 8 max', color: '#00F0FF' },
          { icon: <TrendingUp />, label: 'AVG SCORE', value: `${avgProgress.toFixed(0)}%`, sub: 'progress', color: '#00E676' },
          { icon: <Schedule />, label: 'WEIGHTAGE', value: `${totalWeight}%`, sub: totalWeight === 100 ? 'balanced' : 'incomplete', color: totalWeight === 100 ? '#00E676' : '#FFAB00' },
          { icon: <CheckCircle />, label: 'STATUS', value: sheet?.status || 'N/A', sub: 'goal sheet', color: statusColor },
        ].map((stat, i) => (
          <Card key={stat.label} className={`animate-fade-up stagger-${i + 3}`} sx={{ position: 'relative', overflow: 'hidden' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography className="label" sx={{ fontSize: '0.6rem' }}>{stat.label}</Typography>
                <Box sx={{ color: stat.color, opacity: 0.5, '& svg': { fontSize: '1rem' } }}>{stat.icon}</Box>
              </Box>
              <Typography className="data-value" sx={{ fontSize: '1.6rem', color: stat.color, lineHeight: 1 }}>
                {stat.value}
              </Typography>
              <Typography className="mono" sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.5 }}>
                {stat.sub}
              </Typography>
            </CardContent>
            {/* Bottom glow line */}
            <Box sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${stat.color}40, transparent)` }} />
          </Card>
        ))}
      </Box>

      {/* Goals List */}
      <Box className="animate-fade-up stagger-5" sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography className="label">MY GOALS</Typography>
          {(sheet?.status === 'DRAFT' || sheet?.status === 'RETURNED') && (
            <Button
              variant="contained"
              size="small"
              onClick={() => router.push('/employee/goals/create')}
              endIcon={<ArrowIcon />}
              sx={{ fontSize: '0.78rem', py: 0.8 }}
            >
              Manage Goals
            </Button>
          )}
        </Box>

        {goals.length === 0 ? (
          <Card sx={{ textAlign: 'center', py: 6 }}>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              No goals created yet for this cycle
            </Typography>
            <Button variant="contained" onClick={() => router.push('/employee/goals/create')}>
              Create Your First Goal
            </Button>
          </Card>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {goals.map((goal: any, idx: number) => {
              const latest = goal.achievements?.[goal.achievements.length - 1];
              const score = latest?.progressScore || 0;
              const progressColor = score >= 80 ? '#00E676' : score >= 50 ? '#FFAB00' : '#FF1744';

              return (
                <Card key={goal.id} className={`animate-fade-up stagger-${Math.min(idx + 1, 8)}`}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      {/* Index */}
                      <Box sx={{
                        width: 32, height: 32, borderRadius: 1.5, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(0,240,255,0.06)', border: '1px solid rgba(0,240,255,0.1)',
                        fontFamily: '"JetBrains Mono"', fontSize: '0.72rem', fontWeight: 700, color: '#00F0FF',
                      }}>
                        {String(idx + 1).padStart(2, '0')}
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                          <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{goal.title}</Typography>
                          <Chip
                            label={goal.thrustArea?.name}
                            size="small"
                            sx={{ height: 20, fontSize: '0.6rem', background: 'rgba(107,122,141,0.08)', color: 'text.secondary' }}
                          />
                          {goal.isShared && (
                            <Chip label="SHARED" size="small" sx={{ height: 20, fontSize: '0.58rem', background: 'rgba(255,60,172,0.08)', color: '#FF3CAC' }} />
                          )}
                        </Box>

                        <Box sx={{ display: 'flex', gap: 3, mt: 1.5, flexWrap: 'wrap' }}>
                          <Box>
                            <Typography className="label" sx={{ fontSize: '0.55rem', mb: 0.3 }}>TYPE</Typography>
                            <Typography className="mono" sx={{ fontSize: '0.72rem' }}>{goal.uomType}</Typography>
                          </Box>
                          <Box>
                            <Typography className="label" sx={{ fontSize: '0.55rem', mb: 0.3 }}>TARGET</Typography>
                            <Typography className="mono" sx={{ fontSize: '0.72rem' }}>
                              {goal.uomType === 'TIMELINE' && goal.targetDate
                                ? new Date(goal.targetDate).toLocaleDateString()
                                : goal.target}
                            </Typography>
                          </Box>
                          <Box>
                            <Typography className="label" sx={{ fontSize: '0.55rem', mb: 0.3 }}>WEIGHT</Typography>
                            <Typography className="mono" sx={{ fontSize: '0.72rem', color: '#00F0FF' }}>{goal.weightage}%</Typography>
                          </Box>
                          {latest && (
                            <Box>
                              <Typography className="label" sx={{ fontSize: '0.55rem', mb: 0.3 }}>PROGRESS</Typography>
                              <Typography className="mono" sx={{ fontSize: '0.72rem', color: progressColor }}>{score.toFixed(0)}%</Typography>
                            </Box>
                          )}
                        </Box>

                        {latest && (
                          <Box sx={{ mt: 1.5 }}>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(score, 100)}
                              sx={{
                                '& .MuiLinearProgress-bar': {
                                  background: `linear-gradient(90deg, ${progressColor}, ${progressColor}88)`,
                                },
                              }}
                            />
                          </Box>
                        )}
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              );
            })}
          </Box>
        )}
      </Box>

      {/* Manager Comment (if returned) */}
      {sheet?.status === 'RETURNED' && sheet?.managerComment && (
        <Card className="animate-fade-up stagger-7" sx={{ borderLeft: '3px solid #FF1744' }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography className="label" sx={{ color: '#FF1744', mb: 1 }}>MANAGER FEEDBACK</Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.7 }}>{sheet.managerComment}</Typography>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
