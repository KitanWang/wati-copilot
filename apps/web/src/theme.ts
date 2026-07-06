import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#087a5b', dark: '#075f48', light: '#d9f8ed' },
    secondary: { main: '#5d52d6' },
    background: { default: '#f5f7f6', paper: '#ffffff' },
    text: { primary: '#13251f', secondary: '#5d6b66' },
    warning: { main: '#b85c00' },
    error: { main: '#c93737' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontSize: '2.25rem', fontWeight: 750, letterSpacing: '-0.035em' },
    h2: { fontSize: '1.55rem', fontWeight: 730, letterSpacing: '-0.02em' },
    h3: { fontSize: '1.1rem', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 10, boxShadow: 'none' } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { size: 'small' } },
  },
});
