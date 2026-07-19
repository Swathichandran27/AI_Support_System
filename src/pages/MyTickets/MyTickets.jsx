import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Tab, Tabs } from '@mui/material';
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

  if (loading) {
    return <LoadingSpinner message="Retrieving support tickets..." />;
  }

  const pageTitle = user.role === 'Support Engineer' ? 'IT Support Queue' : 'My Support Tickets';
  const pageSub = user.role === 'Support Engineer' 
    ? 'View, assign, and resolve tickets filed by company employees.'
    : 'Track the status and resolution notes of your filed tickets.';

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          {pageTitle}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {pageSub}
        </Typography>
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
