import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '../features/auth/LoginPage';
import { GuestRoute, ProtectedRoute } from '../features/auth/RouteGuards';
import { CustomerDisplayPage } from '../features/customer-display/CustomerDisplayPage';
import { PosPage } from '../features/pos/PosPage';
import { AdminProductsPage } from '../features/products/AdminProductsPage';
import { AdminReportsPage } from '../features/reports/AdminReportsPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <GuestRoute>
            {/* <LoginPage /> */}
            <CustomerDisplayPage />
          </GuestRoute>
        }
      />
      <Route path="/customer-display" element={<CustomerDisplayPage />} />

      {/* Staff Routes (Admin & Cashier) */}
      <Route
        path="/pos"
        element={
          <ProtectedRoute allowedRoles={['admin', 'cashier']}>
            <PosPage />
          </ProtectedRoute>
        }
      />

      {/* Admin-Only Routes */}
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminProductsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Default & Fallback */}
      <Route path="/" element={<Navigate to="/pos" replace />} />
      <Route path="*" element={<Navigate to="/pos" replace />} />
    </Routes>
  );
}
