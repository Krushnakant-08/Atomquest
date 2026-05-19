'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { goalAPI, achievementAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Select,
  MenuItem, FormControl, InputLabel, Alert, LinearProgress, Chip,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';

export default function CheckInPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const period = params.period as string;
  const [sheet, setSheet] = useState<any>(null);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState<Record<string, any>>({});

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }

    const load = async () => {
      try {
        const sheetRes = await goalAPI.getMySheet();
        setSheet(sheetRes.data);
        if (sheetRes.data?.id) {
          const achRes = await achievementAPI.getAchievements(sheetRes.data.id, period);
          setAchievements(achRes.data);
          // Pre-fill form
          const initial: Record<string, any> = {};
          achRes.data.forEach((a: any) => {
            initial[a.goalId] = {
              actualValue: a.achievement?.actualValue ?? '',
              actualDate: a.achievement?.actualDate ? a.achievement.actualDate.split('T')[0] : '',
              status: a.achievement?.status || 'NOT_STARTED',
            };
          });
          setFormData(initial);
        }
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, authLoading, router, period]);

  const handleSave = async (goalId: string) => {
    setSaving(goalId);
    setError('');
    try {
      const data = formData[goalId];
      await achievementAPI.logAchievement(goalId, period, {
        actualValue: data.actualValue !== '' ? parseFloat(data.actualValue) : undefined,
        actualDate: data.actualDate || undefined,
        status: data.status,
      });
      setSuccess(`Achievement saved for "${achievements.find(a => a.goalId === goalId)?.title}"`);
      // Reload
      const achRes = await achievementAPI.getAchievements(sheet.id, period);
      setAchievements(achRes.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(null);
    }
  };

  const updateField = (goalId: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [goalId]: { ...prev[goalId], [field]: value },
    }));
  };

  if (authLoading || loading) {
    return <DashboardLayout><Box sx={{ p: 4 }}><LinearProgress /></Box></DashboardLayout>;
  }

  if (sheet?.status !== 'LOCKED') {
    return (
      <DashboardLayout>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h5" sx={{ mb: 1 }}>Goals Not Locked</Typography>
          <Typography color="text.secondary">
            Your goals must be approved and locked before you can log achievements.
          </Typography>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>QUARTERLY CHECK-IN</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          {period.replace('_', ' ')} <Box component="span" sx={{ color: '#00F0FF' }}>Achievements</Box>
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Log your actual performance against targets for this period
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {achievements.map((item: any, idx: number) => {
          const data = formData[item.goalId] || { actualValue: '', actualDate: '', status: 'NOT_STARTED' };
          const score = item.achievement?.progressScore;
          const scoreColor = score >= 80 ? '#00E676' : score >= 50 ? '#FFAB00' : score > 0 ? '#FF1744' : '#6B7A8D';

          return (
            <Card key={item.goalId} className={`animate-fade-up stagger-${Math.min(idx + 2, 8)}`}
              sx={{ borderLeft: score !== undefined && score !== null ? `3px solid ${scoreColor}` : undefined }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
                  <Box sx={{ flex: 1, minWidth: 280 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.95rem', mb: 0.5 }}>{item.title}</Typography>
                    <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                      <Chip label={item.thrustArea} size="small" sx={{ height: 18, fontSize: '0.58rem', background: 'rgba(107,122,141,0.06)' }} />
                      <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                        {item.uomType} • Target: {item.uomType === 'TIMELINE' ? new Date(item.targetDate).toLocaleDateString() : item.target} • Weight: {item.weightage}%
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                      {item.uomType === 'TIMELINE' ? (
                        <TextField
                          size="small" label="Actual Date" type="date"
                          value={data.actualDate}
                          onChange={(e) => updateField(item.goalId, 'actualDate', e.target.value)}
                          slotProps={{ inputLabel: { shrink: true } }}
                          sx={{ minWidth: 170 }}
                        />
                      ) : (
                        <TextField
                          size="small" label="Actual Value" type="number"
                          value={data.actualValue}
                          onChange={(e) => updateField(item.goalId, 'actualValue', e.target.value)}
                          sx={{ minWidth: 140 }}
                        />
                      )}

                      <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Status</InputLabel>
                        <Select
                          value={data.status} label="Status"
                          onChange={(e) => updateField(item.goalId, 'status', e.target.value)}
                        >
                          <MenuItem value="NOT_STARTED">Not Started</MenuItem>
                          <MenuItem value="ON_TRACK">On Track</MenuItem>
                          <MenuItem value="COMPLETED">Completed</MenuItem>
                        </Select>
                      </FormControl>

                      <Button
                        variant="contained" size="small"
                        startIcon={<SaveIcon />}
                        onClick={() => handleSave(item.goalId)}
                        disabled={saving === item.goalId}
                        sx={{ height: 40 }}
                      >
                        {saving === item.goalId ? 'Saving...' : 'Save'}
                      </Button>
                    </Box>
                  </Box>

                  {score !== undefined && score !== null && (
                    <Box sx={{ textAlign: 'center', minWidth: 80 }}>
                      <Typography className="label" sx={{ fontSize: '0.55rem', mb: 0.5 }}>SCORE</Typography>
                      <Typography className="data-value" sx={{ fontSize: '1.8rem', color: scoreColor, lineHeight: 1 }}>
                        {score.toFixed(0)}
                      </Typography>
                      <Typography className="mono" sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>%</Typography>
                    </Box>
                  )}
                </Box>

                {score !== undefined && score !== null && (
                  <Box sx={{ mt: 2 }}>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(score, 100)}
                      sx={{ '& .MuiLinearProgress-bar': { background: `linear-gradient(90deg, ${scoreColor}, ${scoreColor}88)` } }}
                    />
                  </Box>
                )}
              </CardContent>
            </Card>
          );
        })}
      </Box>
    </DashboardLayout>
  );
}
