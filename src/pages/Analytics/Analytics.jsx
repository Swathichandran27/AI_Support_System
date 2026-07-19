import React, { useEffect, useState } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Divider,
  Stack,
  Chip,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SpeedIcon from '@mui/icons-material/Speed';
import BugReportIcon from '@mui/icons-material/BugReport';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { ticketService } from '../../services/ticketService';
import { useNotification } from '../../context/NotificationContext';
import DashboardCard from '../../components/DashboardCard/DashboardCard';

const SVGBarChart = ({ data, color = '#a78bfa', label }) => {
  const max = Math.max(...data.map((d) => d.value), 1);
  const BAR_W = 28;
  const GAP = 12;
  const HEIGHT = 120;
  const WIDTH = data.length * (BAR_W + GAP) + GAP;

  return (
    <Box>
      {label && (
        <Typography variant="caption" color="text.disabled" fontWeight={700} sx={{ letterSpacing: '0.5px', mb: 1, display: 'block' }}>
          {label}
        </Typography>
      )}
      <svg width="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT + 30}`} style={{ overflow: 'visible' }}>
        {data.map((d, i) => {
          const barH = Math.max((d.value / max) * HEIGHT, 4);
          const x = GAP + i * (BAR_W + GAP);
          const y = HEIGHT - barH;
          return (
            <g key={i}>
              <rect x={x} y={0} width={BAR_W} height={HEIGHT} rx={6} fill="rgba(255,255,255,0.03)" />
              <rect x={x} y={y} width={BAR_W} height={barH} rx={6} fill={color} opacity={0.85} />
              <text x={x + BAR_W / 2} y={y - 5} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.6)" fontWeight="600">
                {d.value}
              </text>
              <text x={x + BAR_W / 2} y={HEIGHT + 18} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.4)">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </Box>
  );
};

const DonutChart = ({ segments, size = 140 }) => {
  const r = 50;
  const circ = 2 * Math.PI * r;
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  let cumulative = 0;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="16" />
      {segments.map((seg, i) => {
        const frac = seg.value / total;
        const dashArray = `${frac * circ} ${circ}`;
        const offset = circ - cumulative * circ;
        cumulative += frac;
        return (
          <circle
            key={i}
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth="16"
            strokeDasharray={dashArray}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transform: 'rotate(-90deg)', transformOrigin: '60px 60px' }}
          />
        );
      })}
      <text x="60" y="56" textAnchor="middle" fontSize="18" fontWeight="700" fill="white">{total}</text>
      <text x="60" y="70" textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)">Total</text>
    </svg>
  );
};

const CategoryBar = ({ label, count, total, color }) => {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <Box>
      <Box display="flex" justifyContent="space-between" mb={0.5}>
        <Typography variant="body2" fontWeight={600}>{label}</Typography>
        <Typography variant="body2" color="text.secondary">{count} <span style={{ opacity: 0.5 }}>({pct}%)</span></Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 8,
          borderRadius: 4,
          backgroundColor: 'rgba(255,255,255,0.05)',
          '& .MuiLinearProgress-bar': { backgroundColor: color, borderRadius: 4 },
        }}
      />
    </Box>
  );
};

const Analytics = () => {
  const { showNotification } = useNotification();
  const [loading, setLoading] = useState(true);
  const [allTickets, setAllTickets] = useState([]);
  const [period, setPeriod] = useState('7d');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const tickets = await ticketService.getAll();
        setAllTickets(tickets);
      } catch (err) {
        showNotification('Failed to load analytics data', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const counts = {
    open: allTickets.filter((t) => t.status === 'Open').length,
    assigned: allTickets.filter((t) => t.status === 'Assigned').length,
    inProgress: allTickets.filter((t) => t.status === 'In Progress').length,
    resolved: allTickets.filter((t) => t.status === 'Resolved').length,
    closed: allTickets.filter((t) => t.status === 'Closed').length,
  };

  const total = allTickets.length;
  const resolvedRate = total > 0 ? Math.round(((counts.resolved + counts.closed) / total) * 100) : 0;

  const priorityCounts = {
    Critical: allTickets.filter((t) => t.priority === 'Critical').length,
    High: allTickets.filter((t) => t.priority === 'High').length,
    Medium: allTickets.filter((t) => t.priority === 'Medium').length,
    Low: allTickets.filter((t) => t.priority === 'Low').length,
  };

  const categoryCounts = allTickets.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {});

  const sortedCategories = Object.entries(categoryCounts).sort(([, a], [, b]) => b - a).slice(0, 8);

  const categoryColors = ['#a78bfa','#10b981','#38bdf8','#f59e0b','#f472b6','#34d399','#818cf8','#fb923c'];

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    const count = allTickets.filter((t) => {
      const td = new Date(t.createdDate);
      return td.getDate() === d.getDate() && td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
    }).length;
    return { label: dayLabel, value: count };
  });

  const statusSegments = [
    { label: 'Open', value: counts.open, color: '#38bdf8' },
    { label: 'Assigned', value: counts.assigned, color: '#a78bfa' },
    { label: 'In Progress', value: counts.inProgress, color: '#f59e0b' },
    { label: 'Resolved', value: counts.resolved, color: '#10b981' },
    { label: 'Closed', value: counts.closed, color: '#475569' },
  ];

  if (loading) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="60vh" gap={2}>
        <CircularProgress size={48} sx={{ color: 'primary.main' }} />
        <Typography color="text.secondary">Crunching analytics data...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box mb={4} display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.5} mb={0.5}>
            <TrendingUpIcon sx={{ color: 'primary.main', fontSize: 28 }} />
            <Typography variant="h4" fontWeight={800}>Analytics & Insights</Typography>
          </Stack>
          <Typography variant="body1" color="text.secondary">
            Real-time overview of your IT support operations and ticket performance.
          </Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Period</InputLabel>
          <Select value={period} label="Period" onChange={(e) => setPeriod(e.target.value)}>
            <MenuItem value="7d">Last 7 Days</MenuItem>
            <MenuItem value="30d">Last 30 Days</MenuItem>
            <MenuItem value="all">All Time</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard title="Total Tickets" count={total} icon={BugReportIcon} color="primary" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard title="Resolved + Closed" count={counts.resolved + counts.closed} icon={AssignmentTurnedInIcon} color="resolved" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2.5, borderRadius: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: '12px', backgroundColor: 'rgba(251, 191, 36, 0.1)' }}>
              <SpeedIcon sx={{ color: '#f59e0b', fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">RESOLUTION RATE</Typography>
              <Typography variant="h4" fontWeight={800} color="#f59e0b">{resolvedRate}%</Typography>
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2.5, borderRadius: 3 }}>
            <Box sx={{ p: 1.5, borderRadius: '12px', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
              <BugReportIcon sx={{ color: '#ef4444', fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">CRITICAL TICKETS</Typography>
              <Typography variant="h4" fontWeight={800} color="#ef4444">{priorityCounts.Critical}</Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={4} mb={4}>
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6" fontWeight={700}>Ticket Volume Trend</Typography>
              <Chip label="Daily" size="small" sx={{ backgroundColor: 'rgba(167,139,250,0.1)', color: 'primary.main', fontWeight: 700 }} />
            </Box>
            <Divider sx={{ mb: 3 }} />
            <SVGBarChart data={last7Days} color="#a78bfa" label="TICKETS CREATED PER DAY" />
          </Paper>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Status Breakdown</Typography>
            <Divider sx={{ mb: 3 }} />
            <Box display="flex" justifyContent="center" mb={3}>
              <DonutChart segments={statusSegments} />
            </Box>
            <Stack spacing={1.5}>
              {statusSegments.map((seg) => (
                <Box key={seg.label} display="flex" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: seg.color, flexShrink: 0 }} />
                    <Typography variant="body2" color="text.secondary">{seg.label}</Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={700}>{seg.value}</Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        <Grid item xs={12} lg={7}>
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Tickets by Category</Typography>
            <Divider sx={{ mb: 3 }} />
            <Stack spacing={2.5}>
              {sortedCategories.length === 0 ? (
                <Typography variant="body2" color="text.disabled" textAlign="center" py={4}>No category data available.</Typography>
              ) : (
                sortedCategories.map(([cat, count], i) => (
                  <CategoryBar key={cat} label={cat} count={count} total={total} color={categoryColors[i % categoryColors.length]} />
                ))
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={5}>
          <Stack spacing={4} height="100%">
            <Paper sx={{ p: 3, borderRadius: 3, flexGrow: 1 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>Priority Distribution</Typography>
              <Divider sx={{ mb: 3 }} />
              <Grid container spacing={2}>
                {[
                  { label: 'Critical', count: priorityCounts.Critical, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
                  { label: 'High', count: priorityCounts.High, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
                  { label: 'Medium', count: priorityCounts.Medium, color: '#38bdf8', bg: 'rgba(56,189,248,0.1)' },
                  { label: 'Low', count: priorityCounts.Low, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
                ].map((p) => (
                  <Grid item xs={6} key={p.label}>
                    <Box sx={{ p: 2.5, borderRadius: 2, backgroundColor: p.bg, textAlign: 'center', border: `1px solid ${p.color}30` }}>
                      <Typography variant="h3" fontWeight={800} color={p.color}>{p.count}</Typography>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>{p.label}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Paper>

            <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(16, 185, 129, 0.25)', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.06) 0%, rgba(167, 139, 250, 0.04) 100%)' }}>
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <AutoAwesomeIcon sx={{ color: 'secondary.main' }} />
                <Typography variant="h6" fontWeight={800}>AuraAI Insights</Typography>
              </Box>
              <Divider sx={{ opacity: 0.3, mb: 2 }} />
              <Stack spacing={1.5}>
                {[
                  priorityCounts.Critical > 0 && `⚠️ ${priorityCounts.Critical} critical ticket(s) need urgent attention.`,
                  resolvedRate < 50 && `📉 Resolution rate (${resolvedRate}%) is below target. Focus on open tickets.`,
                  resolvedRate >= 80 && `✅ Excellent! Resolution rate is ${resolvedRate}% — keep it up!`,
                  counts.open > 3 && `🔔 ${counts.open} tickets are unassigned and awaiting triage.`,
                  sortedCategories[0] && `📦 "${sortedCategories[0][0]}" is the most common issue category.`,
                  !priorityCounts.Critical && !counts.open && `🟢 No critical or open tickets — system is healthy.`,
                ].filter(Boolean).slice(0, 4).map((insight, i) => (
                  <Paper key={i} sx={{ px: 1.5, py: 1, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 2 }}>
                    <Typography variant="body2" color="text.secondary" lineHeight={1.6}>{insight}</Typography>
                  </Paper>
                ))}
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Analytics;
