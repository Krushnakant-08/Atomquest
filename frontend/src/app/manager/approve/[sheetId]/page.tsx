'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { goalAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert,
  LinearProgress, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import { CheckCircle, Undo, Edit as EditIcon } from '@mui/icons-material';

export default function ApprovalPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const sheetId = params.sheetId as string;
  const [sheets, setSheets] = useState<any[]>([]);
  const [sheet, setSheet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [returnComment, setReturnComment] = useState('');
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [editValues, setEditValues] = useState({ target: '', weightage: '' });

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }

    goalAPI.getTeamSheets()
      .then(({ data }) => {
        setSheets(data);
        const found = data.find((s: any) => s.id === sheetId);
        setSheet(found || null);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router, sheetId]);

  const handleApprove = async () => {
    try {
      await goalAPI.approveSheet(sheetId);
      setSuccess('Goal sheet approved and locked!');
      router.push('/manager/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to approve');
    }
  };

  const handleReturn = async () => {
    if (!returnComment.trim()) { setError('Comment is required'); return; }
    try {
      await goalAPI.returnSheet(sheetId, returnComment);
      setSuccess('Goal sheet returned to employee');
      router.push('/manager/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to return');
    }
  };

  const handleInlineEdit = async () => {
    if (!editingGoal) return;
    try {
      await goalAPI.inlineEdit(editingGoal.id, {
        target: editValues.target ? parseFloat(editValues.target) : undefined,
        weightage: editValues.weightage ? parseFloat(editValues.weightage) : undefined,
      });
      setEditingGoal(null);
      setSuccess('Goal updated');
      // Reload
      const { data } = await goalAPI.getTeamSheets();
      setSheets(data);
      setSheet(data.find((s: any) => s.id === sheetId));
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to edit');
    }
  };

  if (authLoading || loading) {
    return <DashboardLayout><Box sx={{ p: 4 }}><LinearProgress /></Box></DashboardLayout>;
  }

  if (!sheet) {
    return (
      <DashboardLayout>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h5">Goal sheet not found</Typography>
          <Button variant="outlined" onClick={() => router.push('/manager/dashboard')} sx={{ mt: 2 }}>
            Back to Dashboard
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  const goals = sheet.goals || [];
  const totalWeight = goals.reduce((s: number, g: any) => s + g.weightage, 0);

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>GOAL REVIEW</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          {sheet.user?.name}
        </Typography>
        <Typography className="mono" sx={{ fontSize: '0.78rem', color: 'text.secondary', mt: 0.5 }}>
          {sheet.user?.email} • {sheet.user?.department} • {goals.length} goals • {totalWeight}% total weight
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      {/* Goals */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 4 }}>
        {goals.map((goal: any, idx: number) => {
          const colors = ['#00F0FF', '#FF3CAC', '#00E676', '#FFAB00', '#A855F7', '#EC4899', '#06B6D4', '#F97316'];
          const color = colors[idx % colors.length];
          return (
            <Card key={goal.id} className={`animate-fade-up stagger-${Math.min(idx + 2, 8)}`}
              sx={{ borderLeft: `3px solid ${color}` }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 600, mb: 0.5 }}>{goal.title}</Typography>
                    {goal.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem', mb: 1 }}>
                        {goal.description}
                      </Typography>
                    )}
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                      <Chip label={goal.thrustArea?.name} size="small" sx={{ height: 18, fontSize: '0.58rem', background: 'rgba(107,122,141,0.06)' }} />
                      <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                        {goal.uomType} • Target: {goal.uomType === 'TIMELINE' ? new Date(goal.targetDate).toLocaleDateString() : goal.target} • Weight: {goal.weightage}%
                      </Typography>
                    </Box>
                  </Box>
                  {sheet.status === 'SUBMITTED' && (
                    <Button
                      size="small" startIcon={<EditIcon />}
                      onClick={() => {
                        setEditingGoal(goal);
                        setEditValues({ target: String(goal.target), weightage: String(goal.weightage) });
                      }}
                      sx={{ color: 'text.secondary', fontSize: '0.75rem' }}
                    >
                      Edit
                    </Button>
                  )}
                </Box>
              </CardContent>
            </Card>
          );
        })}
      </Box>

      {/* Actions */}
      {sheet.status === 'SUBMITTED' && (
        <Box className="animate-fade-up stagger-6" sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<CheckCircle />}
            onClick={handleApprove}
            sx={{ background: 'linear-gradient(135deg, #00E676, #00B85C)', color: '#07080C' }}
          >
            Approve & Lock
          </Button>
          <Button
            variant="outlined"
            startIcon={<Undo />}
            onClick={() => setReturnDialogOpen(true)}
            sx={{ borderColor: 'rgba(255,23,68,0.3)', color: '#FF1744', '&:hover': { borderColor: '#FF1744', background: 'rgba(255,23,68,0.05)' } }}
          >
            Return for Rework
          </Button>
        </Box>
      )}

      {/* Return Dialog */}
      <Dialog open={returnDialogOpen} onClose={() => setReturnDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Return for Rework</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Provide feedback for {sheet.user?.name} on what needs to be revised.
          </Typography>
          <TextField
            fullWidth multiline rows={4} label="Manager Comment" required
            value={returnComment}
            onChange={(e) => setReturnComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setReturnDialogOpen(false)} sx={{ color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleReturn}
            sx={{ background: 'linear-gradient(135deg, #FF1744, #CC1236)', color: '#fff' }}>
            Return
          </Button>
        </DialogActions>
      </Dialog>

      {/* Inline Edit Dialog */}
      <Dialog open={!!editingGoal} onClose={() => setEditingGoal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Edit Goal</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField
            size="small" label="Target" type="number"
            value={editValues.target}
            onChange={(e) => setEditValues({ ...editValues, target: e.target.value })}
          />
          <TextField
            size="small" label="Weightage (%)" type="number"
            value={editValues.weightage}
            onChange={(e) => setEditValues({ ...editValues, weightage: e.target.value })}
            helperText="Min 10%"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setEditingGoal(null)} sx={{ color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleInlineEdit}>Save Changes</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
