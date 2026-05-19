'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { goalAPI, adminAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Select,
  MenuItem, FormControl, InputLabel, Alert, Chip, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, LinearProgress,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Send as SendIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';

const UOM_TYPES = [
  { value: 'NUMERIC_MIN', label: 'Numeric (Higher = Better)', desc: 'e.g. Revenue, NPS' },
  { value: 'NUMERIC_MAX', label: 'Numeric (Lower = Better)', desc: 'e.g. TAT, Defect Rate' },
  { value: 'TIMELINE', label: 'Timeline (Date-based)', desc: 'e.g. Project delivery date' },
  { value: 'ZERO_BASED', label: 'Zero-Based (Zero = 100%)', desc: 'e.g. Safety incidents' },
];

export default function GoalCreatePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [sheet, setSheet] = useState<any>(null);
  const [thrustAreas, setThrustAreas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  // New goal form
  const [newGoal, setNewGoal] = useState({
    thrustAreaId: '', title: '', description: '',
    uomType: 'NUMERIC_MIN', target: '', targetDate: '', weightage: '',
  });

  const loadData = async () => {
    try {
      const [sheetRes, areasRes] = await Promise.all([
        goalAPI.getMySheet(),
        adminAPI.getThrustAreas(),
      ]);
      setSheet(sheetRes.data);
      setThrustAreas(areasRes.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }
    loadData();
  }, [user, authLoading, router]);

  const goals = sheet?.goals || [];
  const totalWeight = goals.reduce((s: number, g: any) => s + g.weightage, 0);
  const canEdit = sheet?.status === 'DRAFT' || sheet?.status === 'RETURNED';
  const canSubmit = canEdit && goals.length > 0 && Math.abs(totalWeight - 100) < 0.01;

  const handleAddGoal = async () => {
    setSaving(true);
    setError('');
    try {
      await goalAPI.addGoal(sheet.id, {
        ...newGoal,
        target: parseFloat(newGoal.target) || 0,
        weightage: parseFloat(newGoal.weightage) || 0,
        targetDate: newGoal.targetDate || undefined,
      });
      setNewGoal({ thrustAreaId: '', title: '', description: '', uomType: 'NUMERIC_MIN', target: '', targetDate: '', weightage: '' });
      setDialogOpen(false);
      setSuccess('Goal added successfully');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add goal');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (goalId: string) => {
    try {
      await goalAPI.deleteGoal(goalId);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete goal');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await goalAPI.submitSheet(sheet.id);
      setSuccess('Goal sheet submitted for approval!');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return <DashboardLayout><Box sx={{ p: 4 }}><LinearProgress /></Box></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      {/* Header */}
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>GOAL MANAGEMENT</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          My Goal Sheet
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mt: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <Chip
            label={sheet?.status}
            size="small"
            sx={{
              fontFamily: '"JetBrains Mono"', fontWeight: 700, fontSize: '0.65rem',
              letterSpacing: '0.08em',
              background: sheet?.status === 'LOCKED' ? 'rgba(0,240,255,0.08)' : sheet?.status === 'SUBMITTED' ? 'rgba(255,171,0,0.08)' : sheet?.status === 'RETURNED' ? 'rgba(255,23,68,0.08)' : 'rgba(107,122,141,0.08)',
              color: sheet?.status === 'LOCKED' ? '#00F0FF' : sheet?.status === 'SUBMITTED' ? '#FFAB00' : sheet?.status === 'RETURNED' ? '#FF1744' : '#6B7A8D',
              border: '1px solid',
              borderColor: sheet?.status === 'LOCKED' ? 'rgba(0,240,255,0.15)' : sheet?.status === 'SUBMITTED' ? 'rgba(255,171,0,0.15)' : sheet?.status === 'RETURNED' ? 'rgba(255,23,68,0.15)' : 'rgba(107,122,141,0.12)',
            }}
          />
          <Typography className="mono" sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
            {goals.length}/8 goals
          </Typography>
          <Typography className="mono" sx={{
            fontSize: '0.72rem',
            color: totalWeight === 100 ? '#00E676' : totalWeight > 100 ? '#FF1744' : '#FFAB00',
          }}>
            {totalWeight}% / 100% weight
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      {/* Weightage Bar */}
      <Box className="animate-fade-up stagger-2" sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 0.5, height: 8, borderRadius: 1, overflow: 'hidden', background: 'rgba(107,122,141,0.06)' }}>
          {goals.map((g: any, i: number) => {
            const colors = ['#00F0FF', '#FF3CAC', '#00E676', '#FFAB00', '#A855F7', '#EC4899', '#06B6D4', '#F97316'];
            return (
              <Box
                key={g.id}
                sx={{
                  width: `${g.weightage}%`, height: '100%',
                  background: colors[i % colors.length],
                  borderRadius: 0.5,
                  transition: 'width 0.5s ease',
                }}
              />
            );
          })}
        </Box>
      </Box>

      {/* Goals */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 3 }}>
        {goals.map((goal: any, idx: number) => {
          const colors = ['#00F0FF', '#FF3CAC', '#00E676', '#FFAB00', '#A855F7', '#EC4899', '#06B6D4', '#F97316'];
          const color = colors[idx % colors.length];
          return (
            <Card key={goal.id} className={`animate-fade-up stagger-${Math.min(idx + 3, 8)}`}
              sx={{ borderLeft: `3px solid ${color}` }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                      <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{goal.title}</Typography>
                      <Chip label={goal.thrustArea?.name} size="small"
                        sx={{ height: 18, fontSize: '0.58rem', background: 'rgba(107,122,141,0.06)', color: 'text.secondary' }} />
                    </Box>
                    {goal.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem', mb: 1 }}>
                        {goal.description}
                      </Typography>
                    )}
                    <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                      {[
                        { l: 'UoM', v: goal.uomType },
                        { l: 'TARGET', v: goal.uomType === 'TIMELINE' ? new Date(goal.targetDate).toLocaleDateString() : goal.target },
                        { l: 'WEIGHT', v: `${goal.weightage}%`, c: color },
                      ].map((d) => (
                        <Box key={d.l}>
                          <Typography className="label" sx={{ fontSize: '0.52rem', mb: 0.2 }}>{d.l}</Typography>
                          <Typography className="mono" sx={{ fontSize: '0.72rem', color: (d as any).c || 'text.primary' }}>{d.v}</Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                  {canEdit && (
                    <IconButton size="small" onClick={() => handleDelete(goal.id)}
                      sx={{ color: 'text.secondary', '&:hover': { color: '#FF1744' } }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              </CardContent>
            </Card>
          );
        })}
      </Box>

      {/* Action Buttons */}
      {canEdit && (
        <Box className="animate-fade-up stagger-6" sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
            disabled={goals.length >= 8}
            sx={{ flex: { xs: 1, sm: 'none' } }}
          >
            Add Goal {goals.length >= 8 ? '(Max 8)' : ''}
          </Button>
          {canSubmit && (
            <Button
              variant="contained"
              startIcon={submitting ? undefined : <SendIcon />}
              onClick={handleSubmit}
              disabled={submitting}
              sx={{ flex: { xs: 1, sm: 'none' } }}
            >
              {submitting ? 'Submitting...' : 'Submit for Approval'}
            </Button>
          )}
        </Box>
      )}

      {/* Add Goal Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Add New Goal</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
          <FormControl fullWidth size="small">
            <InputLabel>Thrust Area</InputLabel>
            <Select
              value={newGoal.thrustAreaId}
              label="Thrust Area"
              onChange={(e) => setNewGoal({ ...newGoal, thrustAreaId: e.target.value })}
            >
              {thrustAreas.map((ta: any) => (
                <MenuItem key={ta.id} value={ta.id}>{ta.name}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth size="small" label="Goal Title" required
            value={newGoal.title}
            onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
          />

          <TextField
            fullWidth size="small" label="Description" multiline rows={2}
            value={newGoal.description}
            onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
          />

          <FormControl fullWidth size="small">
            <InputLabel>UoM Type</InputLabel>
            <Select
              value={newGoal.uomType}
              label="UoM Type"
              onChange={(e) => setNewGoal({ ...newGoal, uomType: e.target.value })}
            >
              {UOM_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  <Box>
                    <Typography sx={{ fontSize: '0.85rem' }}>{t.label}</Typography>
                    <Typography className="mono" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>{t.desc}</Typography>
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {newGoal.uomType === 'TIMELINE' ? (
            <TextField
              fullWidth size="small" label="Target Date" type="date" required
              value={newGoal.targetDate}
              onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          ) : (
            <TextField
              fullWidth size="small" label="Target Value" type="number" required
              value={newGoal.target}
              onChange={(e) => setNewGoal({ ...newGoal, target: e.target.value })}
            />
          )}

          <TextField
            fullWidth size="small" label="Weightage (%)" type="number" required
            value={newGoal.weightage}
            onChange={(e) => setNewGoal({ ...newGoal, weightage: e.target.value })}
            helperText={`Min 10%, remaining: ${100 - totalWeight}%`}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDialogOpen(false)} sx={{ color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleAddGoal} disabled={saving || !newGoal.title || !newGoal.thrustAreaId}>
            {saving ? 'Adding...' : 'Add Goal'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
