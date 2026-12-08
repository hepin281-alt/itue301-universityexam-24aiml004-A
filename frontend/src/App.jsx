import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/LoginPage';
import PatientDashboardPage from './pages/PatientDashboardPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DoctorRouteGuard from './components/auth/DoctorRouteGuard';
import AdminRouteGuard from './components/auth/AdminRouteGuard';
import { Card, LoadingSpinner } from './components/ui';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

function DoctorSuspenseFallback() {
  return (
    <Card>
      <div style={{ padding: '32px 0', display: 'flex', justifyContent: 'center' }}>
        <LoadingSpinner size="lg" label="Loading doctor tools…" />
      </div>
    </Card>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <PatientDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/book"
              element={
                <ProtectedRoute>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute>
                  <DoctorRouteGuard>
                    <Suspense fallback={<DoctorSuspenseFallback />}>
                      <DoctorPanel />
                    </Suspense>
                  </DoctorRouteGuard>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminRouteGuard>
                    <Suspense fallback={<DoctorSuspenseFallback />}>
                      <AdminPanel />
                    </Suspense>
                  </AdminRouteGuard>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
