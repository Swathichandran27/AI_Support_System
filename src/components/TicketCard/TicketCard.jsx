import React from 'react';
import { Card, CardContent, Typography, Box, Stack } from '@mui/material';
import StatusBadge from '../StatusBadge/StatusBadge';
import PriorityBadge from '../PriorityBadge/PriorityBadge';

const TicketCard = ({ ticket, onClick }) => {
  const formattedDate = ticket.createdDate
    ? new Date(ticket.createdDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <Card
      onClick={() => onClick?.(ticket.id)}
      sx={{
        cursor: 'pointer',
        transition: 'all 0.2s',
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: 'primary.main',
          boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.3)',
        },
      }}
    >
      <CardContent sx={{ padding: '16px !important' }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            {ticket.id}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {formattedDate}
          </Typography>
        </Box>

        <Typography variant="h6" fontWeight={700} noWrap mb={1.5}>
          {ticket.title}
        </Typography>

        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: '60%' }}>
            By: {ticket.createdBy?.name || 'Anonymous'}
          </Typography>
          <Typography variant="caption" color="primary.main" fontWeight={600}>
            {ticket.category}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} mt={2} justifyContent="flex-end">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
        </Stack>
      </CardContent>
    </Card>
  );
};

export default TicketCard;
