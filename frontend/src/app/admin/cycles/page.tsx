'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { adminAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert,
  LinearProgress, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import { Add as AddIcon, CheckCircle } from '@mui/icons-material';

export default function CycleManagement() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [cycles, setCycles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    year: new Date().getFullYear(), goalOpenDate: '', q1OpenDate: '',
    q2OpenDate: '', q3OpenDate: '', q4OpenDate: '',
  });

  const load = async () => {
    try {
      const { data } = await adminAPI.getCycles();
      setCycles(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'ADMIN') { router.replace('/login'); return; }
    load();
  }, [user, authLoading, router]);

  const handleCreate = async () => {
    try {
      await adminAPI.createCycle(form);
      setSuccess('Cycle created');
      setDialogOpen(false);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create');
    }
  };

  const handleActivate = async (id: string) => {
    try {
      await adminAPI.activateCycle(id);
      setSuccess('Cycle activated');
      await load();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to activate');
    }
  };

  if (authLoading || loading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography className="label" sx={{ mb: 1 }}>CYCLE MANAGEMENT</Typography>
            <Typography variant="h3" sx={{ fontWeight: 800 }}>Goal Cycles</Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            New Cycle
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {cycles.map((cycle: any, idx: number) => (
          <Card key={cycle.id} className={`animate-fade-up stagger-${Math.min(idx + 2, 8)}`}
            sx={cycle.isActive ? { borderLeft: '3px solid #00F0FF' } : {}}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: '1.1rem' }}>FY {cycle.year}</Typography>
                    {cycle.isActive && (
                      <Chip label="ACTIVE" size="small" sx={{
                        fontFamily: '"JetBrains Mono"', fontSize: '0.58rem', fontWeight: 700,
                        background: 'rgba(0,240,255,0.08)', color: '#00F0FF', border: '1px solid rgba(0,240,255,0.15)',
                      }} />
                    )}
                  </Box>
                  <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                    Goal Open: {new Date(cycle.goalOpenDate).toLocaleDateString()} •
                    Q1: {new Date(cycle.q1OpenDate).toLocaleDateString()} •
                    Q2: {new Date(cycle.q2OpenDate).toLocaleDateString()} •
                    Q3: {new Date(cycle.q3OpenDate).toLocaleDateString()} •
                    Q4: {new Date(cycle.q4OpenDate).toLocaleDateString()}
                  </Typography>
                </Box>
                {!cycle.isActive && (
                  <Button variant="outlined" size="small" onClick={() => handleActivate(cycle.id)}
                    startIcon={<CheckCircle />}>
                    Activate
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Create New Cycle</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '16px !important' }}>
          <TextField size="small" label="Year" type="number" value={form.year}
            onChange={(e) => setForm({ ...form, year: parseInt(e.target.value) })} />
          {[
            { key: 'goalOpenDate', label: 'Goal Setting Opens' },
            { key: 'q1OpenDate', label: 'Q1 Check-in Opens' },
            { key: 'q2OpenDate', label: 'Q2 Check-in Opens' },
            { key: 'q3OpenDate', label: 'Q3 Check-in Opens' },
            { key: 'q4OpenDate', label: 'Q4/Annual Review Opens' },
          ].map((f) => (
            <TextField key={f.key} size="small" label={f.label} type="date"
              value={(form as any)[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          ))}
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDialogOpen(false)} sx={{ color: 'text.secondary' }}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate}>Create & Activate</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
