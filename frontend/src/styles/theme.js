import { createTheme } from '@mui/material/styles';

const getDesignTokens = (mode) => ({
  palette: {
    mode,
    ...(mode === 'dark'
      ? {
          // Dark palette - Premium Charcoal & Violet
          primary: {
            main: '#a78bfa', // Lavender/Violet
            light: '#c4b5fd',
            dark: '#7c3aed',
            contrastText: '#0f172a',
          },
          secondary: {
            main: '#10b981', // Emerald
            light: '#34d399',
            dark: '#059669',
            contrastText: '#0f172a',
          },
          background: {
            default: '#090d16', // Deep space dark
            paper: '#111827',   // Card dark
            cardLight: '#1f2937',
          },
          text: {
            primary: '#f3f4f6',
            secondary: '#9ca3af',
            disabled: '#6b7280',
          },
          divider: 'rgba(255, 255, 255, 0.08)',
          action: {
            active: '#a78bfa',
            hover: 'rgba(167, 139, 250, 0.08)',
            selected: 'rgba(167, 139, 250, 0.16)',
          },
        }
      : {
          // Light palette - Sleek Light Slate & Indigo
          primary: {
            main: '#6d28d9', // Deep violet
            light: '#8b5cf6',
            dark: '#4c1d95',
            contrastText: '#ffffff',
          },
          secondary: {
            main: '#059669', // Emerald dark
            light: '#10b981',
            dark: '#047857',
            contrastText: '#ffffff',
          },
          background: {
            default: '#f8fafc', // Light slate
            paper: '#ffffff',   // Pure white
            cardLight: '#f1f5f9',
          },
          text: {
            primary: '#0f172a',
            secondary: '#475569',
            disabled: '#94a3b8',
          },
          divider: 'rgba(15, 23, 42, 0.08)',
          action: {
            active: '#6d28d9',
            hover: 'rgba(109, 40, 217, 0.04)',
            selected: 'rgba(109, 40, 217, 0.08)',
          },
        }),
  },
  typography: {
    fontFamily: [
      'Plus Jakarta Sans',
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontWeight: 800,
      fontSize: '2.5rem',
      lineHeight: 1.2,
    },
    h2: {
      fontWeight: 700,
      fontSize: '2rem',
      lineHeight: 1.3,
    },
    h3: {
      fontWeight: 700,
      fontSize: '1.5rem',
    },
    h4: {
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    h5: {
      fontWeight: 600,
      fontSize: '1.1rem',
    },
    h6: {
      fontWeight: 600,
      fontSize: '1rem',
    },
    body1: {
      fontSize: '0.975rem',
      lineHeight: 1.6,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 16px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
        containedPrimary: {
          background: mode === 'dark' 
            ? 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)'
            : 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
          color: mode === 'dark' ? '#0f172a' : '#ffffff',
          '&:hover': {
            background: mode === 'dark'
              ? 'linear-gradient(135deg, #b79cfe 0%, #8c4ffd 100%)'
              : 'linear-gradient(135deg, #9a6ff8 0%, #7c3ce6 100%)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          backgroundImage: 'none',
          boxShadow: mode === 'dark'
            ? '0 10px 28px 0 rgba(0, 0, 0, 0.38)'
            : '0 10px 28px 0 rgba(15, 23, 42, 0.08)',
          border: mode === 'dark'
            ? '1px solid rgba(255, 255, 255, 0.07)'
            : '1px solid rgba(15, 23, 42, 0.07)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          borderRadius: 18,
          boxShadow: mode === 'dark'
            ? '0 10px 30px 0 rgba(0, 0, 0, 0.3)'
            : '0 10px 30px 0 rgba(15, 23, 42, 0.06)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: mode === 'dark'
            ? '1px solid rgba(255, 255, 255, 0.06)'
            : '1px solid rgba(0, 0, 0, 0.06)',
        },
        head: {
          fontWeight: 700,
          backgroundColor: mode === 'dark' ? '#111827' : '#f8fafc',
        },
      },
    },
  },
});

export const getTheme = (mode) => createTheme(getDesignTokens(mode));
