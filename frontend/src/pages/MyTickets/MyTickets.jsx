import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Tab, Tabs, Button, Tooltip } from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import TicketTable from '../../components/TicketTable/TicketTable';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import { CATEGORIES } from '../CreateTicket/CreateTicket';
import { useNavigate } from 'react-router-dom';

const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

const MyTickets = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab state for Support Engineers ('all' vs 'assigned')
  const [tabValue, setTabValue] = useState(0);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      let data = [];
      if (user.role === 'Support Engineer') {
        data = await ticketService.getAll();
      } else {
        data = await ticketService.getMyTickets();
      }
      setTickets(data);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch tickets list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [user]);

  const handleTicketClick = (id) => {
    navigate(`/tickets/${id}`);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // Filter tickets for support engineers based on active tab
  const displayedTickets = 
    user.role === 'Support Engineer' && tabValue === 1
      ? tickets.filter((t) => t.assignedTo?.id === user.id)
      : tickets;

  const handleExportCSV = () => {
    const headers = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Created Date', 'Assigned To'];
    const rows = displayedTickets.map((t) => [
      t.id,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      t.category,
      t.priority,
      t.status,
      t.createdDate ? new Date(t.createdDate).toLocaleDateString() : '',
      t.assignedTo?.name || 'Unassigned',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tickets_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showNotification(`Exported ${displayedTickets.length} tickets to CSV`, 'success');
  };

  if (loading) {
    return <LoadingSpinner message="Retrieving support tickets..." />;
  }

  const pageTitle = user.role === 'Support Engineer' ? 'IT Support Queue' : 'My Support Tickets';
  const pageSub = user.role === 'Support Engineer' 
    ? 'View, assign, and resolve tickets filed by company employees.'
    : 'Track the status and resolution notes of your filed tickets.';

  return (
    <Box>
      <Box mb={4} display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            {pageTitle}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {pageSub}
          </Typography>
        </Box>
        <Tooltip title={`Export ${displayedTickets.length} ticket(s) to CSV`}>
          <Button
            id="export-csv-btn"
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={handleExportCSV}
            disabled={displayedTickets.length === 0}
            size="small"
            sx={{
              borderColor: 'rgba(167,139,250,0.3)',
              color: 'primary.main',
              '&:hover': { borderColor: 'primary.main', backgroundColor: 'rgba(167,139,250,0.08)' },
              alignSelf: 'flex-start',
              mt: { xs: 0, sm: 0.5 },
            }}
          >
            Export CSV
          </Button>
        </Tooltip>
      </Box>

      {/* Tabs for Support Engineers */}
      {user.role === 'Support Engineer' && (
        <Paper sx={{ mb: 3 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            sx={{ px: 2 }}
          >
            <Tab label="All Tickets Queue" sx={{ fontWeight: 700, py: 2 }} />
            <Tab label={`Assigned to Me (${tickets.filter((t) => t.assignedTo?.id === user.id).length})`} sx={{ fontWeight: 700, py: 2 }} />
          </Tabs>
        </Paper>
      )}

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <TicketTable
          tickets={displayedTickets}
          onTicketClick={handleTicketClick}
          categories={CATEGORIES}
          statuses={STATUSES}
        />
      </Paper>
    </Box>
  );
};

export default MyTickets;
export { STATUSES };
