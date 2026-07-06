import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthPage } from './pages/AuthPage';
import { BuilderPage } from './pages/BuilderPage';
import { DashboardPage } from './pages/DashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { theme } from './theme';

export function App() {
  return (
    <ThemeProvider theme={theme}><CssBaseline /><ErrorBoundary><BrowserRouter><Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedRoute />}><Route element={<AppShell />}><Route index element={<DashboardPage />} /><Route path="automations/:id" element={<BuilderPage />} /><Route path="*" element={<NotFoundPage />} /></Route></Route>
    </Routes></BrowserRouter></ErrorBoundary></ThemeProvider>
  );
}
