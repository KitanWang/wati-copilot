import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import PublishRounded from '@mui/icons-material/PublishRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import { Alert, Box, Button, Chip, Container, Divider, IconButton, Paper, Snackbar, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { automationsApi } from '../api/automations';
import { errorMessage } from '../api/client';
import { LoadingScreen } from '../components/LoadingScreen';
import { FlowCanvas } from '../features/flow/FlowCanvas';
import { ReviewPanel } from '../features/flow/ReviewPanel';
import { SimulatorDialog } from '../features/simulation/SimulatorDialog';
import type { Automation } from '../types/api';

export function BuilderPage() {
  const { id = '' } = useParams();
  const [automation, setAutomation] = useState<Automation | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState(0);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const item = await automationsApi.get(id); setAutomation(item); setName(item.name); }
    catch (reason) { setError(errorMessage(reason)); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const act = async (action: () => Promise<Automation | Automation['validation']>, success: string) => {
    setBusy(true);
    try { await action(); await load(); setToast(success); }
    catch (reason) { setToast(errorMessage(reason)); }
    finally { setBusy(false); }
  };

  if (loading) return <LoadingScreen label="Opening automation canvas…" />;
  if (!automation) return <Container maxWidth="md" sx={{ py: 6 }}><Alert severity="error" action={<Button onClick={() => void load()}>Retry</Button>}>{error || 'Automation not found.'}</Alert></Container>;

  return (
    <Container maxWidth={false} disableGutters>
      <Box sx={{ px: { xs: 2, md: 3 }, py: 2, bgcolor: 'white', borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap' }}>
        <Tooltip title="Back to automations"><IconButton component={Link} to="/"><ArrowBackRounded /></IconButton></Tooltip>
        <TextField value={name} onChange={(event) => setName(event.target.value)} onBlur={() => { if (name.trim() && name !== automation.name) void act(() => automationsApi.update(id, { name: name.trim() }), 'Name saved.'); }} variant="standard" inputProps={{ 'aria-label': 'Automation name', maxLength: 120 }} sx={{ minWidth: { xs: 200, md: 360 }, '& input': { fontWeight: 750, fontSize: 18 } }} />
        <Chip label={automation.status} size="small" color={automation.status === 'PUBLISHED' ? 'success' : 'default'} /><Chip label={`v${automation.version}`} size="small" variant="outlined" />
        <Box flex={1} />
        <Button disabled={busy} onClick={() => void act(() => automationsApi.validate(id), 'Flow review refreshed.')} startIcon={<RefreshRounded />}>Review</Button>
        <Button disabled={busy} variant="outlined" onClick={() => setSimulatorOpen(true)} startIcon={<PlayArrowRounded />}>Test flow</Button>
        <Button disabled={busy || !automation.validation.valid} variant="contained" onClick={() => void act(() => automationsApi.publish(id), 'Automation published.')} startIcon={automation.status === 'PUBLISHED' ? <CheckRounded /> : <PublishRounded />}>{automation.status === 'PUBLISHED' ? 'Published' : 'Publish'}</Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 380px' } }}>
        <Paper square elevation={0} sx={{ minWidth: 0, overflow: 'hidden', borderRight: { lg: '1px solid' }, borderColor: 'divider' }}><FlowCanvas flow={automation.flow} /></Paper>
        <Paper square elevation={0} sx={{ minHeight: 500 }}>
          <Tabs value={tab} onChange={(_event, value: number) => setTab(value)} variant="fullWidth"><Tab label="Explain" /><Tab label={`Review (${automation.validation.errors + automation.validation.warnings})`} /><Tab label="JSON" /></Tabs><Divider />
          <Box sx={{ p: 2.5, maxHeight: { lg: 'calc(100vh - 240px)' }, overflow: 'auto' }}>
            {tab === 0 && <Box><Typography variant="h3" mb={1}>What this flow does</Typography><Typography color="text.secondary" fontSize={13} mb={2}>Generated from: “{automation.intent}”</Typography><Typography component="div" sx={{ whiteSpace: 'pre-line', fontSize: 13, lineHeight: 1.85 }}>{automation.explanation}</Typography></Box>}
            {tab === 1 && <ReviewPanel result={automation.validation} />}
            {tab === 2 && <Box component="pre" sx={{ m: 0, p: 1.5, bgcolor: '#10251e', color: '#d8f6e9', borderRadius: 1.5, overflow: 'auto', fontSize: 11, lineHeight: 1.5 }}>{JSON.stringify(automation.flow, null, 2)}</Box>}
          </Box>
        </Paper>
      </Box>
      <SimulatorDialog automation={automation} open={simulatorOpen} onClose={() => setSimulatorOpen(false)} />
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast('')} message={toast} />
    </Container>
  );
}
