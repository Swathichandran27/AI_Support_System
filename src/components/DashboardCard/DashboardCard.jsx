import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

const DashboardCard = ({ title, count, icon: Icon, color = 'primary', onClick }) => {
  const getColorScheme = (c) => {
    switch (c) {
      case 'primary':
        return {
          glow: 'rgba(167, 139, 250, 0.15)',
          border: 'rgba(167, 139, 250, 0.2)',
          iconBg: 'rgba(167, 139, 250, 0.1)',
          iconColor: '#a78bfa',
        };
      case 'secondary':
      case 'resolved':
        return {
          glow: 'rgba(16, 185, 129, 0.15)',
          border: 'rgba(16, 185, 129, 0.2)',
          iconBg: 'rgba(16, 185, 129, 0.1)',
          iconColor: '#10b981',
        };
      case 'warning':
      case 'inProgress':
        return {
          glow: 'rgba(245, 158, 11, 0.15)',
          border: 'rgba(245, 158, 11, 0.2)',
          iconBg: 'rgba(245, 158, 11, 0.1)',
          iconColor: '#f59e0b',
        };
      case 'error':
      case 'critical':
        return {
          glow: 'rgba(239, 68, 68, 0.15)',
          border: 'rgba(239, 68, 68, 0.2)',
          iconBg: 'rgba(239, 68, 68, 0.1)',
          iconColor: '#ef4444',
        };
      case 'info':
      case 'open':
        return {
          glow: 'rgba(56, 189, 248, 0.15)',
          border: 'rgba(56, 189, 248, 0.2)',
          iconBg: 'rgba(56, 189, 248, 0.1)',
          iconColor: '#38bdf8',
        };
      default:
        return {
          glow: 'rgba(156, 163, 175, 0.15)',
          border: 'rgba(156, 163, 175, 0.2)',
          iconBg: 'rgba(156, 163, 175, 0.1)',
          iconColor: '#9ca3af',
        };
    }
  };

  const scheme = getColorScheme(color);

  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out, border-color 0.2s',
        position: 'relative',
        overflow: 'hidden',
        '&:hover': {
          transform: onClick ? 'translateY(-4px)' : 'none',
          boxShadow: `0 12px 30px 0 ${scheme.glow}`,
          borderColor: scheme.iconColor,
        },
      }}
    >
      {/* Decorative gradient corner bubble */}
      <Box
        sx={{
          position: 'absolute',
          top: -20,
          right: -20,
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${scheme.glow} 0%, transparent 70%)`,
          zIndex: 0,
        }}
      />
      <CardContent sx={{ zIndex: 1, position: 'relative', padding: '24px !important' }}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={600} gutterBottom>
              {title}
            </Typography>
            <Typography variant="h3" component="div" fontWeight={800}>
              {count}
            </Typography>
          </Box>
          {Icon && (
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: scheme.iconBg,
                color: scheme.iconColor,
              }}
            >
              <Icon fontSize="medium" />
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default DashboardCard;
