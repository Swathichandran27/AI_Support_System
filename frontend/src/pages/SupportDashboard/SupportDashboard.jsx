import React, { useEffect, useState } from 'react';
import { Grid, Typography, Button, Box, Paper, Divider, Stack, Tooltip } from '@mui/material';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArchiveIcon from '@mui/icons-material/Archive';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SearchIcon from '@mui/icons-material/Search';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'; // AI icon
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import DashboardCard from '../../components/DashboardCard/DashboardCard';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge/PriorityBadge';

const SupportDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    counts: { open: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0 },
    recentTickets: [], // For engineers, this holds tickets assigned to them
  });

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const data = await ticketService.getDashboardSummary();
        setSummary(data);
      } catch (err) {
        showNotification(err.message || 'Failed to fetch dashboard data', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading engineer console..." />;
  }

  const { counts, recentTickets } = summary;

  return (
    <Box>
      {/* Welcome Header */}
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Engineer Console: {user.name} 🛠️
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage, triage, and resolve incoming IT support issues.
        </Typography>
      </Box>

      {/* Summary metric cards */}
      <Grid container spacing={3} mb={5}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="My Assigned Tickets"
            count={recentTickets.length} // Number of tickets assigned to this engineer
            icon={AssignmentIndIcon}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Open Queue"
            count={counts.open} // Unassigned tickets waiting
            icon={RadioButtonCheckedIcon}
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Total Resolved"
            count={counts.resolved}
            icon={CheckCircleIcon}
            color="resolved"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Total Closed"
            count={counts.closed}
            icon={ArchiveIcon}
            color="default"
          />
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        {/* Recent Assigned Tickets */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>
                Your Assigned Queue (Recent)
              </Typography>
              <Button
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/tickets/my')} // Redirects to assigned tickets view
                size="small"
              >
                Go to Queue
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />

            {recentTickets.length === 0 ? (
              <Box py={6} textAlign="center">
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No tickets currently assigned to you.
                </Typography>
                <Typography variant="body2" color="text.disabled">
                  Check the 'Open Queue' to pull new support requests.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>ID</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>TITLE</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>DEPT / CREATOR</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>PRIORITY</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTickets.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => navigate(`/tickets/${t.id}`)}
                        style={{
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                          transition: 'background 0.2s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <td style={{ padding: '16px 8px', fontWeight: 700, color: '#a78bfa' }}>{t.id}</td>
                        <td style={{ padding: '16px 8px', fontWeight: 600, maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</td>
                        <td style={{ padding: '16px 8px', color: 'gray', fontSize: '0.9rem' }}>
                          {t.createdBy?.name || 'Anonymous'}
                        </td>
                        <td style={{ padding: '16px 8px' }}>
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td style={{ padding: '16px 8px' }}>
                          <StatusBadge status={t.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Quick Actions & AI Triage Panel */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Queue Management
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <Stack spacing={2.5} flexGrow={1}>
              <Paper
                onClick={() => navigate('/tickets/my')}
                sx={{
                  p: 2.5,
                  cursor: 'pointer',
                  backgroundColor: 'background.cardLight',
                  border: '1px solid rgba(255,255,255,0.04)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: 'primary.main',
                    boxShadow: '0 4px 12px rgba(167, 139, 250, 0.1)',
                  },
                }}
              >
                <Box display="flex" alignItems="center" gap={2}>
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '8px',
                      backgroundColor: 'rgba(56, 189, 248, 0.1)',
                      color: 'info.main',
                    }}
                  >
                    <SearchIcon />
                  </Box>
                  <Box>
                    <Typography variant="body1" fontWeight={700}>
                      Triage Open Tickets
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Inspect and assign pending unassigned requests.
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Stack>

            {/* Future AI Features Slots */}
            <Box
              sx={{
                mt: 4,
                p: 2.5,
                borderRadius: '12px',
                border: '1px dashed rgba(16, 185, 129, 0.3)',
                backgroundColor: 'rgba(16, 185, 129, 0.03)',
              }}
            >
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <AutoAwesomeIcon sx={{ color: 'secondary.main', fontSize: '18px' }} />
                <Typography variant="caption" color="secondary.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  AI Copilot Features
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Future integration: AuraAI will suggest similar resolutions, forecast ticket SLA times, and alert you on duplicate reports.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SupportDashboard;
