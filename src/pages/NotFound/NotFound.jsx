import React from 'react';
import { Box, Typography, Button, Container, Card, CardContent } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import HomeIcon from '@mui/icons-material/Home';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 40%), radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.15) 0%, transparent 40%)',
        py: 4,
        px: 2,
      }}
    >
      <Container maxWidth="sm">
        <Card
          sx={{
            textAlign: 'center',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.5)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: 'rgba(17, 24, 39, 0.75)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <CardContent sx={{ p: { xs: 4, sm: 6 } }}>
            <Typography
              variant="h1"
              fontWeight={900}
              sx={{
                background: 'linear-gradient(135deg, #a78bfa 0%, #38bdf8 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontSize: { xs: '6rem', sm: '8rem' },
                lineHeight: 1,
                mb: 2,
              }}
            >
              404
            </Typography>
            <Typography variant="h5" fontWeight={800} mb={2}>
              Page Not Found
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={4}>
              The resource you are looking for has been moved, removed, or is restricted.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              size="large"
              startIcon={<HomeIcon />}
              onClick={() => navigate('/dashboard')}
              sx={{ px: 4, py: 1.2 }}
            >
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default NotFound;
