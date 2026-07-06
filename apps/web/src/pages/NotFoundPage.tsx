import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return <Box textAlign="center" py={10}><Typography variant="h1">404</Typography><Typography color="text.secondary" my={2}>This automation path does not exist.</Typography><Button component={Link} to="/" variant="contained">Back to workspace</Button></Box>;
}
