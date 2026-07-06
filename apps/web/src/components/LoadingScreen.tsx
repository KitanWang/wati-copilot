import { Box, CircularProgress, Typography } from '@mui/material';

export function LoadingScreen({ label = 'Loading workspace…' }: { label?: string }) {
  return <Box sx={{ minHeight: 320, display: 'grid', placeItems: 'center' }}><Box textAlign="center"><CircularProgress size={30} /><Typography color="text.secondary" mt={1.5}>{label}</Typography></Box></Box>;
}
