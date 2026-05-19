'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { adminAPI } from '@/lib/api';
import {
  Box, Typography, Card, CardContent, TextField, Button, Alert,
  LinearProgress, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  Select, MenuItem, FormControl, InputLabel, Avatar,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon } from '@mui/icons-material';

const ROLE_COLORS: Record<string, string> = { ADMIN: '#FF3CAC', MANAGER: '#FFAB00', EMPLOYEE: '#00F0FF' };

export default function UserManagement() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ email: '', name: '', role: 'EMPLOYEE', department: '', managerId: '', password: '' });

  const load = async () => {
    try { const { data } = await adminAPI.getUsers(); setUsers(data); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'ADMIN') { router.replace('/login'); return; }
    load();
  }, [user, authLoading, router]);

  const handleCreate = async () => {
    try { await adminAPI.createUser(form); setSuccess('Created'); setDialogOpen(false); await load(); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    try { await adminAPI.updateUser(editUser.id, { role: editUser.role, department: editUser.department, managerId: editUser.managerId, name: editUser.name }); setSuccess('Updated'); setEditUser(null); await load(); }
    catch (err: any) { setError(err.response?.data?.error || 'Failed'); }
  };

  const managers = users.filter(u => u.role === 'MANAGER' || u.role === 'ADMIN');
  if (authLoading || loading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography className="label" sx={{ mb: 1 }}>USER MANAGEMENT</Typography>
            <Typography variant="h3" sx={{ fontWeight: 800 }}>Users ({users.length})</Typography>
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>Add User</Button>
        </Box>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {users.map((u: any, idx: number) => {
          const c = ROLE_COLORS[u.role] || '#6B7A8D';
          return (
            <Card key={u.id} className={`animate-fade-up stagger-${Math.min(idx+2,8)}`}>
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ width: 36, height: 36, fontSize: '0.7rem', fontWeight: 700, background: `${c}20`, color: c }}>{u.name.split(' ').map((n:string)=>n[0]).join('')}</Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.name}</Typography>
                  <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>{u.email} • {u.department || 'N/A'}{u.manager ? ` • Mgr: ${u.manager.name}` : ''}</Typography>
                </Box>
                <Chip label={u.role} size="small" sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.58rem', background: `${c}10`, color: c, border: `1px solid ${c}20` }} />
                <Button size="small" startIcon={<EditIcon />} onClick={() => setEditUser({...u})} sx={{ color: 'text.secondary' }}>Edit</Button>
              </CardContent>
            </Card>
          );
        })}
      </Box>
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Add User</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField size="small" label="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          <TextField size="small" label="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <TextField size="small" label="Password" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
          <FormControl size="small"><InputLabel>Role</InputLabel><Select value={form.role} label="Role" onChange={e => setForm({...form, role: e.target.value})}><MenuItem value="EMPLOYEE">Employee</MenuItem><MenuItem value="MANAGER">Manager</MenuItem><MenuItem value="ADMIN">Admin</MenuItem></Select></FormControl>
          <TextField size="small" label="Department" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
          <FormControl size="small"><InputLabel>Manager</InputLabel><Select value={form.managerId} label="Manager" onChange={e => setForm({...form, managerId: e.target.value})}><MenuItem value="">None</MenuItem>{managers.map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}</Select></FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}><Button onClick={() => setDialogOpen(false)}>Cancel</Button><Button variant="contained" onClick={handleCreate}>Create</Button></DialogActions>
      </Dialog>
      <Dialog open={!!editUser} onClose={() => setEditUser(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Sora"', fontWeight: 700 }}>Edit User</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          {editUser && <>
            <TextField size="small" label="Name" value={editUser.name} onChange={e => setEditUser({...editUser, name: e.target.value})} />
            <FormControl size="small"><InputLabel>Role</InputLabel><Select value={editUser.role} label="Role" onChange={e => setEditUser({...editUser, role: e.target.value})}><MenuItem value="EMPLOYEE">Employee</MenuItem><MenuItem value="MANAGER">Manager</MenuItem><MenuItem value="ADMIN">Admin</MenuItem></Select></FormControl>
            <TextField size="small" label="Department" value={editUser.department||''} onChange={e => setEditUser({...editUser, department: e.target.value})} />
            <FormControl size="small"><InputLabel>Manager</InputLabel><Select value={editUser.managerId||''} label="Manager" onChange={e => setEditUser({...editUser, managerId: e.target.value})}><MenuItem value="">None</MenuItem>{managers.filter(m=>m.id!==editUser.id).map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}</Select></FormControl>
          </>}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}><Button onClick={() => setEditUser(null)}>Cancel</Button><Button variant="contained" onClick={handleUpdate}>Save</Button></DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
