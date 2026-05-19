'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { adminAPI } from '@/lib/api';
import { Box, Typography, Card, CardContent, Alert, LinearProgress, Chip, Button, Switch, Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControlLabel } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';

export default function EscalationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ trigger: 'GOAL_NOT_SUBMITTED', thresholdDays: 14, notifyEmployee: true, notifyManager: true, notifyHR: false });

  const load = async () => {
    try { const { data } = await adminAPI.getEscalationRules(); setRules(data); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (!authLoading && user?.role === 'ADMIN') load(); else if (!authLoading) router.replace('/login'); }, [user, authLoading, router]);

  const handleCreate = async () => {
    try { await adminAPI.createEscalationRule(form); setDialogOpen(false); setSuccess('Rule created'); await load(); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
  };

  const handleToggle = async (rule: any) => {
    try { await adminAPI.updateEscalationRule(rule.id, { isActive: !rule.isActive }); await load(); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
  };

  if (authLoading || loading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  const triggerColors: Record<string, string> = { GOAL_NOT_SUBMITTED: '#FFAB00', GOAL_NOT_APPROVED: '#FF3CAC', CHECKIN_MISSED: '#FF1744' };

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography className="label" sx={{ mb: 1 }}>ESCALATION ENGINE</Typography>
            <Typography variant="h3" sx={{ fontWeight: 800 }}>Escalation Rules</Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>Add Rule</Button>
        </Box>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {rules.map((rule: any, idx: number) => {
          const c = triggerColors[rule.trigger] || '#6B7A8D';
          return (
            <Card key={rule.id} className={`animate-fade-up stagger-${Math.min(idx+2,8)}`} sx={{ borderLeft: `3px solid ${c}`, opacity: rule.isActive ? 1 : 0.5 }}>
              <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                    <Chip label={rule.trigger.replace(/_/g, ' ')} size="small" sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.6rem', background: `${c}10`, color: c, border: `1px solid ${c}20` }} />
                    {!rule.isActive && <Chip label="DISABLED" size="small" sx={{ fontSize: '0.55rem', background: 'rgba(107,122,141,0.08)', color: '#6B7A8D' }} />}
                  </Box>
                  <Typography className="mono" sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
                    Threshold: {rule.thresholdDays} days •
                    Notify: {[rule.notifyEmployee && 'Employee', rule.notifyManager && 'Manager', rule.notifyHR && 'HR'].filter(Boolean).join(', ')}
                  </Typography>
                </Box>
                <Switch checked={rule.isActive} onChange={() => handleToggle(rule)} sx={{ '& .Mui-checked': { color: '#00F0FF' } }} />
              </CardContent>
            </Card>
          );
        })}
      </Box>
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Add Escalation Rule</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField size="small" label="Trigger" select value={form.trigger} onChange={e => setForm({...form, trigger: e.target.value})}>
            <option value="GOAL_NOT_SUBMITTED">Goal Not Submitted</option>
            <option value="GOAL_NOT_APPROVED">Goal Not Approved</option>
            <option value="CHECKIN_MISSED">Check-in Missed</option>
          </TextField>
          <TextField size="small" label="Threshold (days)" type="number" value={form.thresholdDays} onChange={e => setForm({...form, thresholdDays: parseInt(e.target.value)})} />
          <FormControlLabel control={<Switch checked={form.notifyEmployee} onChange={e => setForm({...form, notifyEmployee: e.target.checked})} />} label="Notify Employee" />
          <FormControlLabel control={<Switch checked={form.notifyManager} onChange={e => setForm({...form, notifyManager: e.target.checked})} />} label="Notify Manager" />
          <FormControlLabel control={<Switch checked={form.notifyHR} onChange={e => setForm({...form, notifyHR: e.target.checked})} />} label="Notify HR" />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}><Button onClick={() => setDialogOpen(false)}>Cancel</Button><Button variant="contained" onClick={handleCreate}>Create</Button></DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
