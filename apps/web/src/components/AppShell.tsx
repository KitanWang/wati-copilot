import AddRounded from '@mui/icons-material/AddRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import { AppBar, Avatar, Box, Button, Container, IconButton, Toolbar, Tooltip, Typography } from '@mui/material';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth-store';
import { Brand } from './Brand';

export function AppShell() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clear = useAuthStore((state) => state.clearSession);
  return (
    <Box minHeight="100vh">
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Container maxWidth="xl"><Toolbar disableGutters sx={{ minHeight: 66, gap: 2 }}>
          <Box component={Link} to="/" sx={{ display: 'flex', mr: 'auto' }}><Brand /></Box>
          <Button component={Link} to="/" startIcon={<AddRounded />} variant="contained">New automation</Button>
          <Tooltip title={user?.email ?? 'Account'}><Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.light', color: 'primary.dark', fontSize: 14 }}>{user?.name?.slice(0, 1).toUpperCase() ?? 'U'}</Avatar></Tooltip>
          <Tooltip title="Sign out"><IconButton aria-label="Sign out" onClick={() => { clear(); void navigate('/login'); }}><LogoutRounded /></IconButton></Tooltip>
        </Toolbar></Container>
      </AppBar>
      <Outlet />
      <Typography component="footer" align="center" color="text.secondary" fontSize={12} py={3}>Prototype — simulations never contact real customers or APIs.</Typography>
    </Box>
  );
}
