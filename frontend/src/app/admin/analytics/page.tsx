'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import DashboardLayout from '@/components/DashboardLayout';
import { reportAPI } from '@/lib/api';
import { Box, Typography, Card, CardContent, Alert, LinearProgress, Button } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Download as DownloadIcon } from '@mui/icons-material';

const COLORS = ['#00F0FF', '#FF3CAC', '#00E676', '#FFAB00', '#A855F7', '#EC4899'];

export default function AnalyticsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [qoq, setQoq] = useState<any[]>([]);
  const [distribution, setDistribution] = useState<any>(null);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [effectiveness, setEffectiveness] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'ADMIN') { router.replace('/login'); return; }
    Promise.all([
      reportAPI.getQoQTrends().catch(() => ({ data: [] })),
      reportAPI.getGoalDistribution().catch(() => ({ data: null })),
      reportAPI.getCompletionHeatmap().catch(() => ({ data: [] })),
      reportAPI.getManagerEffectiveness().catch(() => ({ data: [] })),
    ]).then(([q, d, h, e]) => {
      setQoq(q.data); setDistribution(d.data); setHeatmap(h.data); setEffectiveness(e.data);
    }).catch(() => setError('Failed to load analytics'))
    .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  const handleExport = async () => {
    try {
      const { data } = await reportAPI.exportCSV('active');
      const url = window.URL.createObjectURL(new Blob([data]));
      const a = document.createElement('a'); a.href = url; a.download = 'atomquest_report.csv'; a.click();
    } catch { setError('Export failed'); }
  };

  if (authLoading || loading) return <DashboardLayout><LinearProgress /></DashboardLayout>;

  const thrustData = distribution?.byThrustArea || [];
  const statusData = distribution?.byStatus || [];

  return (
    <DashboardLayout>
      <Box className="animate-fade-up stagger-1" sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography className="label" sx={{ mb: 1 }}>ANALYTICS HUB</Typography>
          <Typography variant="h3" sx={{ fontWeight: 800 }}>Performance <Box component="span" sx={{ color: '#00E676' }}>Analytics</Box></Typography>
        </Box>
        <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExport}>Export CSV</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: 4 }}>
        {/* QoQ Trends */}
        <Card className="animate-fade-up stagger-2">
          <CardContent sx={{ p: 3 }}>
            <Typography className="label" sx={{ mb: 2 }}>QoQ ACHIEVEMENT TRENDS</Typography>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={qoq}>
                <XAxis dataKey="quarter" stroke="#6B7A8D" fontSize={11} fontFamily="JetBrains Mono" />
                <YAxis stroke="#6B7A8D" fontSize={11} fontFamily="JetBrains Mono" unit="%" />
                <Tooltip contentStyle={{ background: '#0D1017', border: '1px solid rgba(107,122,141,0.12)', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }} />
                <Line type="monotone" dataKey="avgScore" stroke="#00F0FF" strokeWidth={2} dot={{ fill: '#00F0FF', r: 4 }} name="Avg Score %" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Goal Distribution by Thrust Area */}
        <Card className="animate-fade-up stagger-3">
          <CardContent sx={{ p: 3 }}>
            <Typography className="label" sx={{ mb: 2 }}>GOALS BY THRUST AREA</Typography>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={thrustData}>
                <XAxis dataKey="thrustArea" stroke="#6B7A8D" fontSize={10} fontFamily="JetBrains Mono" angle={-20} textAnchor="end" height={60} />
                <YAxis stroke="#6B7A8D" fontSize={11} fontFamily="JetBrains Mono" />
                <Tooltip contentStyle={{ background: '#0D1017', border: '1px solid rgba(107,122,141,0.12)', borderRadius: 8 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {thrustData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="animate-fade-up stagger-4">
          <CardContent sx={{ p: 3 }}>
            <Typography className="label" sx={{ mb: 2 }}>SHEET STATUS DISTRIBUTION</Typography>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} innerRadius={45} paddingAngle={3}>
                  {statusData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend formatter={(v: string) => <span style={{ color: '#6B7A8D', fontFamily: 'JetBrains Mono', fontSize: 11 }}>{v}</span>} />
                <Tooltip contentStyle={{ background: '#0D1017', border: '1px solid rgba(107,122,141,0.12)', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Manager Effectiveness */}
        <Card className="animate-fade-up stagger-5">
          <CardContent sx={{ p: 3 }}>
            <Typography className="label" sx={{ mb: 2 }}>MANAGER EFFECTIVENESS</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {effectiveness.map((m: any) => (
                <Box key={m.managerId} sx={{ p: 1.5, borderRadius: 1.5, background: 'rgba(107,122,141,0.03)', border: '1px solid rgba(107,122,141,0.06)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                    <Typography sx={{ fontSize: '0.85rem', fontWeight: 500 }}>{m.managerName}</Typography>
                    <Typography className="mono" sx={{ fontSize: '0.7rem', color: '#00F0FF' }}>{m.approvalRate}% approved</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.5, height: 6, borderRadius: 1, overflow: 'hidden', background: 'rgba(107,122,141,0.06)' }}>
                    <Box sx={{ width: `${m.approvalRate}%`, background: '#00F0FF', borderRadius: 0.5 }} />
                    <Box sx={{ width: `${m.submissionRate - m.approvalRate}%`, background: '#FFAB00', borderRadius: 0.5 }} />
                  </Box>
                  <Typography className="mono" sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.5 }}>
                    {m.totalEmployees} reports • {m.goalsSubmitted} submitted • {m.goalsApproved} approved
                  </Typography>
                </Box>
              ))}
              {effectiveness.length === 0 && <Typography color="text.secondary" sx={{ fontSize: '0.85rem' }}>No manager data</Typography>}
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Heatmap */}
      {heatmap.length > 0 && (
        <Card className="animate-fade-up stagger-6">
          <CardContent sx={{ p: 3 }}>
            <Typography className="label" sx={{ mb: 2 }}>CHECK-IN COMPLETION HEATMAP</Typography>
            <Box sx={{ overflowX: 'auto' }}>
              <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontFamily: '"JetBrains Mono"', fontSize: '0.75rem' }}>
                <thead>
                  <tr>
                    <Box component="th" sx={{ p: 1.5, textAlign: 'left', color: 'text.secondary' }}>Manager</Box>
                    {['Q1', 'Q2', 'Q3', 'Q4_ANNUAL'].map(q => <Box component="th" key={q} sx={{ p: 1.5, textAlign: 'center', color: 'text.secondary' }}>{q}</Box>)}
                  </tr>
                </thead>
                <tbody>
                  {heatmap.map((row: any) => (
                    <tr key={row.managerId}>
                      <Box component="td" sx={{ p: 1.5, fontWeight: 500 }}>{row.managerName}</Box>
                      {['Q1', 'Q2', 'Q3', 'Q4_ANNUAL'].map(q => {
                        const val = row[q] || 0;
                        const bg = val >= 80 ? 'rgba(0,230,118,0.12)' : val >= 50 ? 'rgba(255,171,0,0.12)' : val > 0 ? 'rgba(255,23,68,0.12)' : 'transparent';
                        const color = val >= 80 ? '#00E676' : val >= 50 ? '#FFAB00' : val > 0 ? '#FF1744' : '#6B7A8D';
                        return <Box component="td" key={q} sx={{ p: 1.5, textAlign: 'center', background: bg, color, borderRadius: 1 }}>{val}%</Box>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
