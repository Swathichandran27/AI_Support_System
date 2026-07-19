import React from 'react';
import { Chip } from '@mui/material';

const PriorityBadge = ({ priority }) => {
  const getPriorityConfig = (val) => {
    const priorityLower = val?.toLowerCase();
    switch (priorityLower) {
      case 'low':
        return {
          label: 'Low',
          bg: 'rgba(16, 185, 129, 0.12)', // emerald
          color: '#10b981',
          border: '1px solid rgba(16, 185, 129, 0.3)',
        };
      case 'medium':
        return {
          label: 'Medium',
          bg: 'rgba(245, 158, 11, 0.12)', // amber
          color: '#f59e0b',
          border: '1px solid rgba(245, 158, 11, 0.3)',
        };
      case 'high':
        return {
          label: 'High',
          bg: 'rgba(239, 68, 68, 0.12)', // red/orange
          color: '#ef4444',
          border: '1px solid rgba(239, 68, 68, 0.3)',
        };
      case 'critical':
        return {
          label: 'Critical',
          bg: 'rgba(225, 29, 72, 0.18)', // deep rose red
          color: '#f43f5e',
          border: '1px solid rgba(225, 29, 72, 0.4)',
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

  const config = getPriorityConfig(priority);

  return (
    <Chip
      label={config.label}
      size="small"
      sx={{
        backgroundColor: config.bg,
        color: config.color,
        border: config.border,
        fontWeight: 700,
        fontSize: '0.72rem',
        height: '22px',
        borderRadius: '4px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        '& .MuiChip-label': {
          paddingHorizontal: '6px',
        },
      }}
    />
  );
};

export default PriorityBadge;
