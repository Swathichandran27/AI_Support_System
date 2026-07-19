import React from 'react';
import { Chip } from '@mui/material';

const StatusBadge = ({ status }) => {
  const getStatusConfig = (val) => {
    const statusLower = val?.toLowerCase();
    switch (statusLower) {
      case 'open':
        return {
          label: 'Open',
          bg: 'rgba(56, 189, 248, 0.12)', // sky blue
          color: '#38bdf8',
          border: '1px solid rgba(56, 189, 248, 0.3)',
        };
      case 'assigned':
        return {
          label: 'Assigned',
          bg: 'rgba(192, 132, 252, 0.12)', // lavender/purple
          color: '#c084fc',
          border: '1px solid rgba(192, 132, 252, 0.3)',
        };
      case 'in progress':
      case 'inprogress':
        return {
          label: 'In Progress',
          bg: 'rgba(251, 191, 36, 0.12)', // amber
          color: '#fbbf24',
          border: '1px solid rgba(251, 191, 36, 0.3)',
        };
      case 'resolved':
        return {
          label: 'Resolved',
          bg: 'rgba(52, 211, 153, 0.12)', // emerald
          color: '#34d399',
          border: '1px solid rgba(52, 211, 153, 0.3)',
        };
      case 'closed':
        return {
          label: 'Closed',
          bg: 'rgba(156, 163, 175, 0.12)', // gray
          color: '#9ca3af',
          border: '1px solid rgba(156, 163, 175, 0.3)',
        };
      default:
        return {
          label: val || 'Unknown',
          bg: 'rgba(156, 163, 175, 0.12)',
          color: '#9ca3af',
          border: '1px solid rgba(156, 163, 175, 0.3)',
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <Chip
      label={config.label}
      size="small"
      sx={{
        backgroundColor: config.bg,
        color: config.color,
        border: config.border,
        fontWeight: 600,
        fontSize: '0.75rem',
        height: '24px',
        borderRadius: '6px',
        '& .MuiChip-label': {
          paddingHorizontal: '8px',
        },
      }}
    />
  );
};

export default StatusBadge;
