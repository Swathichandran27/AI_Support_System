import React from 'react';
import { Box, Typography, Link, Container } from '@mui/material';

const Footer = () => {
  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Box
          display="flex"
          flexDirection={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          gap={1.5}
        >
          <Typography variant="body2" color="text.secondary">
            {'© '}
            {new Date().getFullYear()}{' '}
            <Link color="inherit" href="#" sx={{ fontWeight: 600, textDecoration: 'none' }}>
              AuraIT Support System
            </Link>
            {'. All rights reserved.'}
          </Typography>
          <Typography variant="caption" color="text.disabled">
            Powered by Aura AI Operations Suite
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
