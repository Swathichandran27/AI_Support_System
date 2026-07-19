import React from 'react';
import { CircularProgress, Backdrop, Box, Typography } from '@mui/material';

const LoadingSpinner = ({ global = false, message = 'Loading...' }) => {
  if (global) {
    return (
      <Backdrop
        sx={{
          color: 'primary.main',
          zIndex: (theme) => theme.zIndex.drawer + 999,
          flexDirection: 'column',
          gap: 2,
          backgroundColor: 'rgba(9, 13, 22, 0.85)',
          backdropFilter: 'blur(4px)',
        }}
        open={true}
      >
        <CircularProgress color="inherit" size={50} />
        <Typography variant="body1" color="text.secondary" fontWeight={500}>
          {message}
        </Typography>
      </Backdrop>
    );
  }

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="200px"
      width="100%"
      gap={1.5}
    >
      <CircularProgress color="primary" size={40} />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
};

export default LoadingSpinner;
