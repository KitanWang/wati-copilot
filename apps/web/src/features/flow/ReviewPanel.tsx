import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Alert, Box, Chip, List, ListItem, ListItemIcon, ListItemText, Stack, Typography } from '@mui/material';
import type { ValidationResult } from '../../types/api';

export function ReviewPanel({ result }: { result: ValidationResult }) {
  return (
    <Stack spacing={2}>
      <Alert severity={result.valid ? result.warnings ? 'warning' : 'success' : 'error'}>
        {result.valid ? `Ready to publish${result.warnings ? ` with ${result.warnings} warning${result.warnings === 1 ? '' : 's'}` : ''}.` : `${result.errors} blocking error${result.errors === 1 ? '' : 's'} found.`}
      </Alert>
      <Box display="flex" gap={1}><Chip label={`${result.errors} errors`} color={result.errors ? 'error' : 'default'} size="small" /><Chip label={`${result.warnings} warnings`} color={result.warnings ? 'warning' : 'default'} size="small" /></Box>
      {result.issues.length === 0 ? <Box textAlign="center" py={4}><CheckCircleRounded color="success" sx={{ fontSize: 42 }} /><Typography fontWeight={700}>No issues found</Typography><Typography color="text.secondary" fontSize={13}>Every node is reachable and the flow has a clean ending.</Typography></Box> : (
        <List disablePadding>{result.issues.map((issue, index) => (
          <ListItem key={`${issue.code}-${index}`} alignItems="flex-start" disableGutters sx={{ borderBottom: '1px solid', borderColor: 'divider', py: 1.3 }}>
            <ListItemIcon sx={{ minWidth: 34, mt: 0.4 }}>{issue.severity === 'ERROR' ? <ErrorOutlineRounded color="error" fontSize="small" /> : <WarningAmberRounded color="warning" fontSize="small" />}</ListItemIcon>
            <ListItemText primary={issue.message} secondary={issue.suggestion} primaryTypographyProps={{ fontWeight: 650, fontSize: 13 }} secondaryTypographyProps={{ fontSize: 12, mt: 0.4 }} />
          </ListItem>
        ))}</List>
      )}
    </Stack>
  );
}
