import React, { useState } from 'react';
import { Box, CssBaseline, Toolbar } from '@mui/material';
import Navbar from '../Navbar/Navbar';
import Sidebar, { drawerWidth } from '../Sidebar/Sidebar';
import Footer from '../Footer/Footer';

const Layout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleDrawerClose = () => {
    setMobileOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
      <CssBaseline />
      
      {/* Top Navbar */}
      <Navbar onMenuToggle={handleDrawerToggle} />

      <Box sx={{ display: 'flex', flexGrow: 1 }}>
        {/* Left Navigation Sidebar */}
        <Sidebar mobileOpen={mobileOpen} onMobileClose={handleDrawerClose} />

        {/* Main Content Area */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, sm: 3 },
            width: { md: `calc(100% - ${drawerWidth}px)` },
            display: 'flex',
            flexDirection: 'column',
            minHeight: 'calc(100vh - 64px)', // Account for navbar height
            backgroundColor: 'background.default',
          }}
        >
          {/* Mobile spacing for content since mobile drawer is temporary and overlaying */}
          <Toolbar sx={{ display: { xs: 'none', md: 'block' } }} />
          
          <Box sx={{ flexGrow: 1, mb: 4 }}>
            {children}
          </Box>

          {/* Footer inside content area to align properly with layout grids */}
          <Footer />
        </Box>
      </Box>
    </Box>
  );
};

export default Layout;
