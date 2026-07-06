import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';

interface State { failed: boolean }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State { return { failed: true }; }

  componentDidCatch(error: Error, info: ErrorInfo) { console.error('UI error boundary', error, info); }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Box sx={{ maxWidth: 600, mx: 'auto', p: 4 }}>
        <Typography variant="h2" mb={2}>The canvas hit a snag</Typography>
        <Alert severity="error" sx={{ mb: 2 }}>Your saved automation is safe. Reload the page to restore the editor.</Alert>
        <Button variant="contained" onClick={() => window.location.reload()}>Reload</Button>
      </Box>
    );
  }
}
