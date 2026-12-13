import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/ToastContext';
import { AuthProvider } from '../features/auth/AuthContext';

export function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
