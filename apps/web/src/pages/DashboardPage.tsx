import AddRounded from '@mui/icons-material/AddRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardActions, CardContent, Chip, CircularProgress, Container, Grid, IconButton, InputAdornment, Paper, Skeleton, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { automationsApi } from '../api/automations';
import { errorMessage } from '../api/client';
import type { Automation } from '../types/api';

const schema = z.object({ intent: z.string().trim().min(15, 'Describe the trigger and at least one action.').max(4000) });
type FormValues = z.infer<typeof schema>;

const examples = [
  'When a new contact messages us, ask if they are a buyer or seller, route buyers to sales and send sellers our help article.',
  'When someone messages us, wait 2 hours, send a welcome message, then assign the conversation to support.',
  'When an order changes, call our API, notify the customer, and assign the conversation to operations.',
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) as Resolver<FormValues>, defaultValues: { intent: examples[0]! } });

  const load = useCallback(async () => {
    setLoading(true); setLoadError('');
    try { setItems((await automationsApi.list(search)).data); }
    catch (reason) { setLoadError(errorMessage(reason)); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 250); return () => window.clearTimeout(timer); }, [load]);

  const generate = async ({ intent }: FormValues) => {
    try { const created = await automationsApi.generate(intent); void navigate(`/automations/${created.id}`); }
    catch (reason) { setToast(errorMessage(reason)); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this automation and its simulation history?')) return;
    try { await automationsApi.remove(id); setItems((value) => value.filter((item) => item.id !== id)); setToast('Automation deleted.'); }
    catch (reason) { setToast(errorMessage(reason)); }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Box sx={{ position: { lg: 'sticky' }, top: 100 }}>
            <Chip label="Automation Builder Copilot" color="primary" variant="outlined" size="small" />
            <Typography variant="h1" mt={2}>What should happen?</Typography>
            <Typography color="text.secondary" mt={1} mb={3} maxWidth={580}>Describe the trigger, questions, conditions, timing, and actions. Copilot turns it into a reviewable flow.</Typography>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Box component="form" onSubmit={(event) => void handleSubmit(generate)(event)}>
                <TextField label="Describe your automation" placeholder="When a contact…" fullWidth multiline minRows={7} error={!!errors.intent} helperText={errors.intent?.message ?? 'Be specific about routing and timing for a stronger first draft.'} {...register('intent')} />
                <Button type="submit" fullWidth variant="contained" size="large" disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : <AddRounded />} sx={{ mt: 2 }}>{isSubmitting ? 'Building your flow…' : 'Generate automation'}</Button>
              </Box>
            </Paper>
            <Typography variant="overline" color="text.secondary" display="block" mt={2.5}>Try an example</Typography>
            <Stack spacing={1}>{examples.map((example, index) => <Button key={example} onClick={() => setValue('intent', example, { shouldValidate: true })} variant="text" color="inherit" sx={{ justifyContent: 'flex-start', textAlign: 'left', px: 1, fontSize: 12 }}><Box component="span" color="primary.main" fontWeight={800} mr={1}>{index + 1}</Box>{example}</Button>)}</Stack>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Box display="flex" alignItems={{ xs: 'stretch', sm: 'center' }} flexDirection={{ xs: 'column', sm: 'row' }} gap={2} mb={2.5}>
            <Box mr="auto"><Typography variant="h2">Your automations</Typography><Typography color="text.secondary" fontSize={13}>{items.length} result{items.length === 1 ? '' : 's'}</Typography></Box>
            <TextField value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search automations" aria-label="Search automations" InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> }} />
          </Box>
          {loadError && <Alert severity="error" action={<Button onClick={() => void load()}>Retry</Button>}>{loadError}</Alert>}
          {loading ? <Grid container spacing={2}>{[1, 2, 3].map((value) => <Grid key={value} size={{ xs: 12, sm: 6 }}><Skeleton variant="rounded" height={180} /></Grid>)}</Grid> : items.length === 0 && !loadError ? <Paper variant="outlined" sx={{ py: 8, px: 3, textAlign: 'center' }}><Typography variant="h3">No automations found</Typography><Typography color="text.secondary" mt={1}>{search ? 'Try a different search.' : 'Your first generated flow will appear here.'}</Typography></Paper> : (
            <Grid container spacing={2}>{items.map((item) => (
              <Grid key={item.id} size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 10px 28px rgba(16,46,36,.08)' } }}>
                <CardContent sx={{ flex: 1 }}><Box display="flex" alignItems="center" gap={1} mb={1.5}><Chip label={item.status} size="small" color={item.status === 'PUBLISHED' ? 'success' : 'default'} /><Typography ml="auto" color="text.secondary" fontSize={11}>v{item.version}</Typography></Box><Typography variant="h3" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.name}</Typography><Typography color="text.secondary" fontSize={12} mt={1.2} sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.intent}</Typography><Box display="flex" gap={1} mt={2}><Chip size="small" label={`${item.flow.nodes.length} nodes`} /><Chip size="small" label={item.validation.valid ? `${item.validation.warnings} warnings` : `${item.validation.errors} errors`} color={item.validation.valid ? 'warning' : 'error'} variant="outlined" /></Box></CardContent>
                <CardActions sx={{ px: 2, pb: 2 }}><Button component={Link} to={`/automations/${item.id}`} endIcon={<ArrowForwardRounded />}>Open flow</Button><IconButton aria-label={`Delete ${item.name}`} onClick={() => void remove(item.id)} sx={{ ml: 'auto' }}><DeleteOutlineRounded fontSize="small" /></IconButton></CardActions>
              </Card></Grid>
            ))}</Grid>
          )}
        </Grid>
      </Grid>
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast('')} message={toast} />
    </Container>
  );
}
