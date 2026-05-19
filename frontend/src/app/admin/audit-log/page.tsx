'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { adminAPI } from '@/lib/api';
import { Box, Typography, Card, CardContent, Alert, LinearProgress, Chip } from '@mui/material';

export default function AuditLogPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'ADMIN') { router.replace('/login'); return; }
    adminAPI.getAuditLogs({ limit: 100 })
      .then(({ data }) => setLogs(data))
      .catch((err) => setError(err.response?.data?.error || 'Failed'))
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  if (authLoading || loading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  const actionColors: Record<string, string> = { APPROVE: '#00E676', RETURN: '#FF1744', EDIT: '#FFAB00', UNLOCK: '#A855F7' };

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4 }}>
        <Typography className="label" sx={{ mb: 1 }}>AUDIT TRAIL</Typography>
        <Typography variant="h3" sx={{ fontWeight: 800 }}>Audit Log</Typography>
        <Typography className="mono" sx={{ fontSize: '0.78rem', color: 'text.secondary', mt: 0.5 }}>{logs.length} entries</Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
        {logs.map((log: any, idx: number) => {
          const color = actionColors[log.action] || '#6B7A8D';
          return (
            <Card key={log.id} className={`animate-fade-up stagger-${Math.min(idx+2,8)}`}
              sx={{ borderLeft: `2px solid ${color}` }}>
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Chip label={log.action} size="small" sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.58rem', fontWeight: 700, background: `${color}10`, color, border: `1px solid ${color}20`, minWidth: 70 }} />
                <Box sx={{ flex: 1, minWidth: 200 }}>
                  <Typography sx={{ fontSize: '0.85rem', fontWeight: 500 }}>
                    <Box component="span" sx={{ color: '#00F0FF' }}>{log.user?.name || 'System'}</Box>
                    {' modified '}
                    <Box component="span" sx={{ fontFamily: '"JetBrains Mono"', fontSize: '0.8rem' }}>{log.entityType}</Box>
                    {log.fieldChanged && <Box component="span" sx={{ color: 'text.secondary' }}>{` → ${log.fieldChanged}`}</Box>}
                  </Typography>
                  {(log.oldValue || log.newValue) && (
                    <Typography className="mono" sx={{ fontSize: '0.68rem', color: 'text.secondary', mt: 0.3 }}>
                      {log.oldValue} → {log.newValue}
                    </Typography>
                  )}
                </Box>
                <Typography className="mono" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                  {new Date(log.timestamp).toLocaleString()}
                </Typography>
              </CardContent>
            </Card>
          );
        })}
        {logs.length === 0 && (
          <Card><CardContent sx={{ textAlign: 'center', py: 4 }}><Typography color="text.secondary">No audit logs yet</Typography></CardContent></Card>
        )}
      </Box>
    </DashboardLayout>
  );
}
