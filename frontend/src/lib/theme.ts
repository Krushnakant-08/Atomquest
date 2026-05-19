'use client';

import { createTheme, alpha } from '@mui/material/styles';

// ──────────────────────────────────────────────────────────
// AtomQuest — "Biopunk Data Terminal"
// Aesthetic: Organic amorphous blobs of bioluminescent color
// behind a near-black void. Razor-sharp geometry over chaos.
// Fonts: Clash Display (headings) + DM Mono (data/labels) + Outfit (body)
// ──────────────────────────────────────────────────────────

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#C8F135',      // Radioactive lime
      light: '#D9F962',
      dark: '#9ABF1A',
      contrastText: '#0B0C0E',
    },
    secondary: {
      main: '#FF6B35',      // Molten coral
      light: '#FF8F65',
      dark: '#CC4A1A',
      contrastText: '#0B0C0E',
    },
    success: {
      main: '#39D98A',
      light: '#5FE3A4',
      dark: '#20A861',
    },
    warning: {
      main: '#FFB800',
      light: '#FFD033',
      dark: '#CC8F00',
    },
    error: {
      main: '#FF3366',
      light: '#FF6680',
      dark: '#CC0033',
    },
    background: {
      default: '#0B0C0E',
      paper: '#111316',
    },
    text: {
      primary: '#EDF0F4',
      secondary: '#636B78',
    },
    divider: 'rgba(99, 107, 120, 0.08)',
  },
  typography: {
    fontFamily: '"Outfit", "DM Sans", sans-serif',
    h1: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.04em',
    },
    h2: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.03em',
    },
    h3: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 600,
      letterSpacing: '-0.025em',
    },
    h4: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    h5: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 600,
    },
    h6: {
      fontFamily: '"Clash Display", "Outfit", sans-serif',
      fontWeight: 600,
    },
    subtitle1: {
      fontFamily: '"Outfit", sans-serif',
      fontWeight: 400,
      letterSpacing: '0.005em',
    },
    subtitle2: {
      fontFamily: '"DM Mono", monospace',
      fontWeight: 500,
      fontSize: '0.68rem',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
    },
    body1: {
      fontFamily: '"Outfit", sans-serif',
      lineHeight: 1.7,
    },
    body2: {
      fontFamily: '"Outfit", sans-serif',
      lineHeight: 1.6,
    },
    caption: {
      fontFamily: '"DM Mono", monospace',
      fontSize: '0.7rem',
      letterSpacing: '0.06em',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
      fontFamily: '"Outfit", sans-serif',
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarWidth: 'thin',
          scrollbarColor: '#1C1F24 transparent',
          '&::-webkit-scrollbar': { width: '4px' },
          '&::-webkit-scrollbar-track': { background: 'transparent' },
          '&::-webkit-scrollbar-thumb': { background: '#1C1F24', borderRadius: '2px' },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '10px 24px',
          fontSize: '0.875rem',
          boxShadow: 'none',
          transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 24px rgba(200, 241, 53, 0.2)',
          },
        },
        contained: {
          background: '#C8F135',
          color: '#0B0C0E',
          fontWeight: 700,
          '&:hover': {
            background: '#D9F962',
            boxShadow: '0 8px 32px rgba(200, 241, 53, 0.35)',
          },
        },
        outlined: {
          borderColor: 'rgba(200, 241, 53, 0.2)',
          color: '#C8F135',
          '&:hover': {
            borderColor: '#C8F135',
            background: 'rgba(200, 241, 53, 0.06)',
          },
        },
        text: {
          color: '#636B78',
          '&:hover': {
            background: 'rgba(99, 107, 120, 0.06)',
            color: '#EDF0F4',
            transform: 'none',
            boxShadow: 'none',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          background: '#111316',
          border: '1px solid rgba(99, 107, 120, 0.08)',
          boxShadow: 'none',
          transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
          backgroundImage: 'none',
          '&:hover': {
            borderColor: 'rgba(200, 241, 53, 0.1)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            background: 'rgba(255,255,255,0.02)',
            '& fieldset': {
              borderColor: 'rgba(99, 107, 120, 0.12)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(200, 241, 53, 0.25)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#C8F135',
              borderWidth: '1.5px',
              boxShadow: '0 0 0 3px rgba(200, 241, 53, 0.06)',
            },
          },
          '& .MuiInputLabel-root.Mui-focused': {
            color: '#C8F135',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontFamily: '"DM Mono", monospace',
          fontWeight: 500,
          fontSize: '0.68rem',
          letterSpacing: '0.04em',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: '#0D0E11',
          borderRight: '1px solid rgba(99, 107, 120, 0.06)',
          backgroundImage: 'none',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'rgba(11, 12, 14, 0.8)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(99, 107, 120, 0.06)',
          boxShadow: 'none',
          backgroundImage: 'none',
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          height: 5,
          backgroundColor: 'rgba(99, 107, 120, 0.08)',
        },
        bar: {
          borderRadius: 4,
          background: 'linear-gradient(90deg, #C8F135, #D9F962)',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid rgba(99, 107, 120, 0.06)',
          padding: '12px 16px',
        },
        head: {
          fontFamily: '"DM Mono", monospace',
          fontWeight: 500,
          color: '#636B78',
          fontSize: '0.65rem',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          backgroundColor: '#C8F135',
          height: 2,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          fontFamily: '"DM Mono", monospace',
          fontSize: '0.7rem',
          fontWeight: 500,
          letterSpacing: '0.08em',
          color: '#636B78',
          '&.Mui-selected': {
            color: '#C8F135',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          background: '#111316',
          border: '1px solid rgba(99, 107, 120, 0.1)',
          borderRadius: 16,
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          backgroundImage: 'none',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          background: '#111316',
          border: '1px solid rgba(99, 107, 120, 0.1)',
          borderRadius: 10,
          boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
          backgroundImage: 'none',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          background: '#1C1F24',
          border: '1px solid rgba(99, 107, 120, 0.1)',
          borderRadius: 6,
          fontFamily: '"DM Mono", monospace',
          fontSize: '0.7rem',
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        switchBase: {
          '&.Mui-checked': {
            color: '#C8F135',
            '& + .MuiSwitch-track': {
              backgroundColor: '#C8F135',
              opacity: 0.3,
            },
          },
        },
      },
    },
  },
});

export default theme;
