import LockOutlined from '@mui/icons-material/LockOutlined';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Container, Link as MuiLink, Paper, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { api, errorMessage } from '../api/client';
import { Brand } from '../components/Brand';
import { useAuthStore } from '../store/auth-store';
import type { AuthResponse } from '../types/api';

const loginSchema = z.object({ email: z.email('Enter a valid email'), password: z.string().min(1, 'Password is required') });
const registerSchema = loginSchema.extend({ name: z.string().min(2, 'Name must have at least 2 characters'), password: z.string().min(8, 'Use at least 8 characters').regex(/\d/, 'Include at least one number') });
type Values = z.infer<typeof registerSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const token = useAuthStore((state) => state.token);
  const setSession = useAuthStore((state) => state.setSession);
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const schema = mode === 'login' ? loginSchema : registerSchema;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) as unknown as Resolver<Values>, defaultValues: { name: '', email: mode === 'login' ? 'demo@wati.io' : '', password: mode === 'login' ? 'Demo1234!' : '' } });
  if (token) return <Navigate to="/" replace />;

  const submit = async (values: Values) => {
    setError('');
    try {
      const payload = mode === 'login' ? { email: values.email, password: values.password } : values;
      const response = await api.post<{ data: AuthResponse }>(`/auth/${mode}`, payload);
      setSession(response.data.data.token, response.data.data.user);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      void navigate(from, { replace: true });
    } catch (reason) { setError(errorMessage(reason)); }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, p: 7, color: 'white', bgcolor: '#0b2019', flexDirection: 'column', justifyContent: 'space-between', backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(0,231,133,.22), transparent 36%), radial-gradient(circle at 80% 70%, rgba(93,82,214,.24), transparent 38%)' }}>
        <Brand /><Box><Typography variant="h1" maxWidth={530}>From one sentence to a testable customer journey.</Typography><Typography mt={2} color="#b9cbc4" maxWidth={500}>Generate Wati-style chatbot flows, inspect every decision, and safely rehearse the conversation before it reaches a contact.</Typography></Box><Typography color="#91a79f" fontSize={13}>Local prototype · deterministic simulations · explainable decisions</Typography>
      </Box>
      <Container maxWidth="sm" sx={{ display: 'grid', placeItems: 'center', py: 5 }}>
        <Paper variant="outlined" sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 4 }}><Brand /></Box>
          <LockOutlined color="primary" /><Typography variant="h2" mt={1}>{mode === 'login' ? 'Welcome back' : 'Create your workspace'}</Typography><Typography color="text.secondary" mt={0.7} mb={3}>{mode === 'login' ? 'Use the seeded demo account or your own login.' : 'Start building testable automations in under a minute.'}</Typography>
          <Box component="form" onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
            <Stack spacing={2}>{error && <Alert severity="error">{error}</Alert>}{mode === 'register' && <TextField label="Name" autoComplete="name" error={!!errors.name} helperText={errors.name?.message} {...register('name')} />}<TextField label="Email" type="email" autoComplete="email" error={!!errors.email} helperText={errors.email?.message} {...register('email')} /><TextField label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} error={!!errors.password} helperText={errors.password?.message} {...register('password')} /><Button type="submit" size="large" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Button></Stack>
          </Box>
          <Typography textAlign="center" color="text.secondary" mt={3} fontSize={13}>{mode === 'login' ? 'New here? ' : 'Already registered? '}<MuiLink component={Link} to={mode === 'login' ? '/register' : '/login'} fontWeight={700}>{mode === 'login' ? 'Create an account' : 'Sign in'}</MuiLink></Typography>
        </Paper>
      </Container>
    </Box>
  );
}
