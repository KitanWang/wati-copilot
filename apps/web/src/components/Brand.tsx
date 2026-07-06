import { Box, Typography } from '@mui/material';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1 }} aria-label="Wati Automation Copilot">
      <Box sx={{ width: 31, height: 25, bgcolor: '#00e785', borderRadius: '8px 8px 8px 3px', border: '2px solid #10251e', position: 'relative', '&::after': { content: '""', position: 'absolute', width: 7, height: 7, right: 1, bottom: -5, bgcolor: '#00e785', clipPath: 'polygon(0 0, 100% 0, 100% 100%)' } }} />
      {!compact && <Typography fontWeight={800} fontSize="1.1rem" letterSpacing="-0.03em">wati <Box component="span" color="text.secondary" fontWeight={650}>copilot</Box></Typography>}
    </Box>
  );
}
