import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Menu,
  MenuItem,
  Avatar,
  Tooltip,
  Divider,
  Chip,
  Badge,
  Popover,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Paper,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import ScienceIcon from '@mui/icons-material/Science';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../context/ThemeModeContext';
import { useNavigate } from 'react-router-dom';
import { isMockEnabled } from '../../services/apiClient';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { mode, toggleTheme } = useThemeMode();
  const navigate = useNavigate();
  
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);

  // Simulated in-app notifications derived from ticket activity
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'success', message: 'TKT-1003 has been resolved by Jane Smith.', time: '2 min ago', read: false },
    { id: 2, type: 'info', message: 'TKT-1004 was assigned to Jane Smith.', time: '1 hour ago', read: false },
    { id: 3, type: 'warning', message: 'TKT-1001 is marked High priority — review needed.', time: '2 hours ago', read: true },
  ]);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfileClick = () => {
    handleMenuClose();
    navigate('/profile');
  };

  const handleLogoutClick = () => {
    handleMenuClose();
    logout();
  };

  const handleNotifOpen = (event) => {
    setNotifAnchor(event.currentTarget);
    // Mark all as read when opened
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotifClose = () => {
    setNotifAnchor(null);
  };

  const notifIcon = (type) => {
    if (type === 'success') return <TaskAltIcon sx={{ color: '#10b981', fontSize: 20 }} />;
    if (type === 'warning') return <WarningAmberIcon sx={{ color: '#f59e0b', fontSize: 20 }} />;
    return <InfoOutlinedIcon sx={{ color: '#38bdf8', fontSize: 20 }} />;
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        color: 'text.primary',
        zIndex: (theme) => theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 1.5, sm: 3 } }}>
        <Box display="flex" alignItems="center" gap={1}>
          {user && (
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={onMenuToggle}
              sx={{ mr: 1, display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
          )}
          {/* Logo / Brand Name */}
          <Typography
            variant="h5"
            noWrap
            component="div"
            fontWeight={800}
            onClick={() => navigate('/')}
            sx={{
              cursor: 'pointer',
              background: mode === 'dark'
                ? 'linear-gradient(90deg, #c4b5fd 0%, #a78bfa 50%, #818cf8 100%)'
                : 'linear-gradient(90deg, #5b21b6 0%, #7c3aed 50%, #4f46e5 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.5px',
            }}
          >
            AuraIT
          </Typography>

          {isMockEnabled() && (
            <Tooltip title="Using Mock Sandbox API (Local Storage)">
              <Chip
                icon={<ScienceIcon sx={{ fontSize: '14px !important', color: '#10b981 !important' }} />}
                label="Sandbox Mode"
                size="small"
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  color: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  fontWeight: 600,
                  fontSize: '11px',
                  height: '20px',
                  ml: 2,
                }}
              />
            </Tooltip>
          )}
        </Box>

        <Box display="flex" alignItems="center" gap={1.5}>
          {/* Notification Bell */}
          {user && (
            <>
              <Tooltip title="Notifications">
                <IconButton onClick={handleNotifOpen} color="inherit" size="medium">
                  <Badge badgeContent={unreadCount} color="error" max={9}
                    sx={{ '& .MuiBadge-badge': { fontSize: '10px', fontWeight: 700, minWidth: 18, height: 18 } }}
                  >
                    {unreadCount > 0
                      ? <NotificationsActiveIcon sx={{ color: '#f59e0b' }} />
                      : <NotificationsNoneIcon />}
                  </Badge>
                </IconButton>
              </Tooltip>
              <Popover
                open={Boolean(notifAnchor)}
                anchorEl={notifAnchor}
                onClose={handleNotifClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    width: 340,
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 3,
                    overflow: 'hidden',
                  },
                }}
              >
                <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="subtitle1" fontWeight={700}>Notifications</Typography>
                  <Typography variant="caption" color="text.secondary">{notifications.length} recent updates</Typography>
                </Box>
                <List disablePadding>
                  {notifications.map((n, i) => (
                    <ListItem
                      key={n.id}
                      divider={i < notifications.length - 1}
                      sx={{
                        px: 2.5,
                        py: 1.5,
                        gap: 1.5,
                        alignItems: 'flex-start',
                        backgroundColor: n.read ? 'transparent' : 'rgba(167,139,250,0.04)',
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 36, mt: 0.25 }}>
                        {notifIcon(n.type)}
                      </ListItemAvatar>
                      <ListItemText
                        primary={n.message}
                        secondary={n.time}
                        primaryTypographyProps={{ fontSize: '13px', lineHeight: 1.5 }}
                        secondaryTypographyProps={{ fontSize: '11px', color: 'text.disabled', mt: 0.25 }}
                      />
                    </ListItem>
                  ))}
                </List>
                <Box sx={{ px: 2.5, py: 1.5, borderTop: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}>
                  <Typography variant="caption" color="primary.main" fontWeight={700} sx={{ cursor: 'pointer' }}>
                    View all notifications
                  </Typography>
                </Box>
              </Popover>
            </>
          )}

          {/* Theme Toggle */}
          <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
            <IconButton onClick={toggleTheme} color="inherit" size="medium">
              {mode === 'dark' ? (
                <LightModeIcon sx={{ color: '#fbbf24' }} />
              ) : (
                <DarkModeIcon sx={{ color: '#4c1d95' }} />
              )}
            </IconButton>
          </Tooltip>

          {/* User Profile Menu */}
          {user && (
            <Box>
              <Tooltip title="Account settings">
                <IconButton
                  onClick={handleMenuOpen}
                  size="small"
                  aria-controls="profile-menu"
                  aria-haspopup="true"
                  aria-expanded={anchorEl ? 'true' : undefined}
                >
                  <Avatar
                    sx={{
                      width: 38,
                      height: 38,
                      bgcolor: 'primary.dark',
                      color: 'primary.contrastText',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      border: '2px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    {user.name?.charAt(0).toUpperCase()}
                  </Avatar>
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={anchorEl}
                id="profile-menu"
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                PaperProps={{
                  sx: {
                    mt: 1.5,
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 3,
                    width: 220,
                  },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                <Box sx={{ px: 2, py: 1.5 }}>
                  <Typography variant="body1" fontWeight={700} noWrap>
                    {user.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {user.email}
                  </Typography>
                  <Chip
                    label={user.role}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{
                      mt: 1,
                      fontWeight: 600,
                      fontSize: '10px',
                      height: '18px',
                    }}
                  />
                </Box>
                <Divider />
                <MenuItem onClick={handleProfileClick} sx={{ py: 1, px: 2 }}>
                  <PersonIcon sx={{ mr: 1.5, fontSize: 20, color: 'text.secondary' }} />
                  Profile Details
                </MenuItem>
                <MenuItem onClick={handleLogoutClick} sx={{ py: 1, px: 2, color: 'error.main' }}>
                  <LogoutIcon sx={{ mr: 1.5, fontSize: 20 }} />
                  Logout
                </MenuItem>
              </Menu>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
