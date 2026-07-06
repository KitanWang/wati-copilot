import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import SmartToyOutlined from '@mui/icons-material/SmartToyOutlined';
import { Alert, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { automationsApi } from '../../api/automations';
import { errorMessage } from '../../api/client';
import type { Automation, Simulation } from '../../types/api';

const configText = (value: unknown, fallback: string) => typeof value === 'string' ? value : fallback;

export function SimulatorDialog({ automation, open, onClose }: { automation: Automation; open: boolean; onClose: () => void }) {
  const questions = useMemo(() => automation.flow.nodes.filter((item) => item.type === 'ASK_QUESTION').map((item) => ({ variable: configText(item.config.variable, 'answer'), prompt: configText(item.config.message, item.label), defaultValue: (item.config.options as string[] | undefined)?.[0] ?? 'yes' })), [automation]);
  const [initialMessage, setInitialMessage] = useState('Hi, I need some help');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Simulation | null>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  useEffect(() => { setAnswers(Object.fromEntries(questions.map((item) => [item.variable, item.defaultValue]))); }, [questions]);
  useEffect(() => { if (!open) { setResult(null); setError(''); } }, [open]);

  const run = async () => {
    setRunning(true); setError('');
    try { setResult(await automationsApi.simulate(automation.id, { initialMessage, answers })); }
    catch (reason) { setError(errorMessage(reason)); }
    finally { setRunning(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle><Box display="flex" alignItems="center" gap={1}><SmartToyOutlined color="primary" />Test conversation</Box><Typography color="text.secondary" fontSize={13} mt={0.5}>No real messages or API calls are sent.</Typography></DialogTitle>
      <DialogContent dividers>
        {!result ? <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Contact’s first message" value={initialMessage} onChange={(event) => setInitialMessage(event.target.value)} fullWidth multiline minRows={2} />
          {questions.map((question) => <TextField key={question.variable} label={`Answer to: ${question.prompt}`} helperText={`Saved as ${question.variable}`} value={answers[question.variable] ?? ''} onChange={(event) => setAnswers((value) => ({ ...value, [question.variable]: event.target.value }))} fullWidth />)}
          {questions.length === 0 && <Alert severity="info">This flow has no question nodes, so only the initial message is needed.</Alert>}
        </Stack> : <Stack spacing={1.5}>
          <Alert severity={result.status === 'COMPLETED' ? 'success' : 'error'}>{result.status === 'COMPLETED' ? `Completed through ${result.visitedNodes.length} nodes.` : result.error}</Alert>
          {result.transcript.map((entry) => (
            <Box key={entry.step} display="flex" gap={1.2} flexDirection={entry.actor === 'CONTACT' ? 'row-reverse' : 'row'}>
              <Avatar sx={{ width: 28, height: 28, fontSize: 11, bgcolor: entry.actor === 'CONTACT' ? 'secondary.main' : entry.actor === 'AGENT' ? 'warning.main' : 'primary.main' }}>{entry.actor[0]}</Avatar>
              <Box sx={{ maxWidth: '80%', bgcolor: entry.actor === 'CONTACT' ? '#f0eeff' : '#edf5f2', px: 1.5, py: 1, borderRadius: 2 }}><Typography fontSize={13}>{entry.message}</Typography><Typography fontSize={10} color="text.secondary" mt={0.3}>{entry.nodeType.replace('_', ' ')}</Typography></Box>
            </Box>
          ))}
          <Divider />
          <Button onClick={() => setResult(null)}>Run another path</Button>
        </Stack>}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button>{!result && <Button onClick={() => void run()} disabled={running || !initialMessage.trim()} variant="contained" startIcon={<PlayArrowRounded />}>{running ? 'Running…' : 'Run simulation'}</Button>}</DialogActions>
    </Dialog>
  );
}
