'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { achievementAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert,
  LinearProgress, Select, MenuItem, FormControl, InputLabel, Chip,
  Tabs, Tab,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';

const PERIODS = ['Q1', 'Q2', 'Q3', 'Q4_ANNUAL'];

export default function ManagerCheckInPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [period, setPeriod] = useState('Q1');
  const [teamView, setTeamView] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    setLoading(true);
    achievementAPI.getTeamCheckInView(period)
      .then(({ data }) => setTeamView(data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [user, authLoading, period]);

  const handleSubmitCheckIn = async (employeeId: string) => {
    const comment = comments[employeeId];
    if (!comment?.trim()) { setError('Comment is required'); return; }
    setSaving(employeeId);
    try {
      await achievementAPI.submitCheckIn({ employeeId, period, comment });
      setSuccess('Check-in comment saved');
      setComments((prev) => ({ ...prev, [employeeId]: '' }));
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(null);
    }
  };

  if (authLoading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>MANAGER CHECK-INS</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          Planned vs <Box component="span" sx={{ color: '#FFAB00' }}>Actual</Box>
        </Typography>
      </Box>

      <Box className="animate-fade-up stagger-2" sx={{ mb: 3 }}>
        <Tabs value={period} onChange={(_, v) => setPeriod(v)}
          sx={{
            '& .MuiTab-root': { fontFamily: '"JetBrains Mono"', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.05em', minWidth: 80 },
            '& .Mui-selected': { color: '#00F0FF' },
            '& .MuiTabs-indicator': { backgroundColor: '#00F0FF' },
          }}
        >
          {PERIODS.map((p) => <Tab key={p} label={p.replace('_', ' ')} value={p} />)}
        </Tabs>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      {loading ? <LinearProgress /> : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {teamView.map((emp: any, idx: number) => (
            <Card key={emp.employee.id} className={`animate-fade-up stagger-${Math.min(idx + 3, 8)}`}>
              <CardContent sx={{ p: 3 }}>
                <Typography sx={{ fontWeight: 700, mb: 0.3 }}>{emp.employee.name}</Typography>
                <Typography className="mono" sx={{ fontSize: '0.72rem', color: 'text.secondary', mb: 2 }}>
                  {emp.employee.email} • {emp.employee.department}
                </Typography>

                {emp.goals.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">No goals for this period</Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                    {emp.goals.map((g: any) => {
                      const score = g.achievement?.progressScore;
                      const scoreColor = score >= 80 ? '#00E676' : score >= 50 ? '#FFAB00' : score > 0 ? '#FF1744' : '#6B7A8D';
                      return (
                        <Box key={g.id} sx={{
                          p: 1.5, borderRadius: 1.5,
                          background: 'rgba(107,122,141,0.03)',
                          border: '1px solid rgba(107,122,141,0.06)',
                          display: 'flex', alignItems: 'center', gap: 2,
                        }}>
                          <Box sx={{ flex: 1 }}>
                            <Typography sx={{ fontSize: '0.85rem', fontWeight: 500 }}>{g.title}</Typography>
                            <Typography className="mono" sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
                              Target: {g.uomType === 'TIMELINE' ? new Date(g.targetDate).toLocaleDateString() : g.target} •
                              Actual: {g.achievement?.actualValue ?? 'N/A'} •
                              Weight: {g.weightage}%
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right', minWidth: 60 }}>
                            {score !== undefined && score !== null ? (
                              <Typography className="data-value" sx={{ fontSize: '1.2rem', color: scoreColor }}>
                                {score.toFixed(0)}%
                              </Typography>
                            ) : (
                              <Typography className="mono" sx={{ fontSize: '0.7rem', color: '#6B7A8D' }}>—</Typography>
                            )}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}

                {/* Check-in Comment */}
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                  <TextField
                    fullWidth size="small" multiline rows={2}
                    placeholder={`Add ${period} check-in comment for ${emp.employee.name.split(' ')[0]}...`}
                    value={comments[emp.employee.id] || ''}
                    onChange={(e) => setComments((prev) => ({ ...prev, [emp.employee.id]: e.target.value }))}
                  />
                  <Button
                    variant="contained" size="small"
                    startIcon={<SaveIcon />}
                    onClick={() => handleSubmitCheckIn(emp.employee.id)}
                    disabled={saving === emp.employee.id}
                    sx={{ minWidth: 100, height: 56 }}
                  >
                    {saving === emp.employee.id ? '...' : 'Save'}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </DashboardLayout>
  );
}
