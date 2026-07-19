import React, { useEffect, useState } from 'react';
import { Grid, Typography, Button, Box, Paper, Divider, Stack } from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import ListAltIcon from '@mui/icons-material/ListAlt';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import DashboardCard from '../../components/DashboardCard/DashboardCard';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge/PriorityBadge';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    counts: { open: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0 },
    recentTickets: [],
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
    return <LoadingSpinner message="Loading dashboard statistics..." />;
  }

  const { counts, recentTickets } = summary;

  return (
    <Box>
      {/* Welcome banner */}
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Hello, {user.name} 👋
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back to AuraIT. Here is the current status of your submitted IT support requests.
        </Typography>
      </Box>

      {/* Summary metrics cards */}
      <Grid container spacing={3} mb={5}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Open Tickets"
            count={counts.open}
            icon={ConfirmationNumberIcon}
            color="open"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Assigned"
            count={counts.assigned}
            icon={PendingActionsIcon}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="In Progress"
            count={counts.inProgress}
            icon={PlayArrowIcon}
            color="inProgress"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Resolved"
            count={counts.resolved}
            icon={CheckCircleIcon}
            color="resolved"
          />
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        {/* Recent Tickets Table */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>
                Recent Submitted Tickets
              </Typography>
              <Button
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/tickets/my')}
                size="small"
              >
                View All
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />

            {recentTickets.length === 0 ? (
              <Box py={6} textAlign="center">
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No support tickets found.
                </Typography>
                <Typography variant="body2" color="text.disabled">
                  Click 'Create Ticket' below to raise your first request.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>TICKET ID</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>TITLE</th>
                      <th style={{ padding: '12px 8px', color: 'gray', fontSize: '0.8rem', fontWeight: 700 }}>CATEGORY</th>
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
                        <td style={{ padding: '16px 8px' }}>{t.category}</td>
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

        {/* Quick Actions Panel */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>
              Quick Help Actions
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <Stack spacing={2.5} flexGrow={1}>
              <Paper
                onClick={() => navigate('/tickets/create')}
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
                      backgroundColor: 'rgba(167, 139, 250, 0.1)',
                      color: 'primary.main',
                    }}
                  >
                    <AddCircleIcon />
                  </Box>
                  <Box>
                    <Typography variant="body1" fontWeight={700}>
                      Create Support Ticket
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      File a new hardware, software, or network issue.
                    </Typography>
                  </Box>
                </Box>
              </Paper>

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
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      color: 'secondary.main',
                    }}
                  >
                    <ListAltIcon />
                  </Box>
                  <Box>
                    <Typography variant="body1" fontWeight={700}>
                      View My Tickets
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Search, filter, and track statuses of all raised tickets.
                    </Typography>
                  </Box>
                </Box>
              </Paper>
            </Stack>
            
            {/* Future AI Chat Assistant Slot */}
            <Box
              sx={{
                mt: 4,
                p: 2,
                borderRadius: '8px',
                border: '1px dashed rgba(167, 139, 250, 0.3)',
                backgroundColor: 'rgba(167, 139, 250, 0.03)',
                textAlign: 'center',
              }}
            >
              <Typography variant="caption" color="primary.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                AI Assistant Preview
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Future integration: Chat directly with AuraAI to troubleshoot common IT problems instantly.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EmployeeDashboard;
