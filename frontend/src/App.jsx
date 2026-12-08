import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import PatientDashboardPage from './pages/PatientDashboardPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import DoctorRouteGuard from './components/auth/DoctorRouteGuard';
import { Card, LoadingSpinner } from './components/ui';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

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
            <Route path="/" element={<PatientDashboardPage />} />
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
            <Route
              path="/doctor"
              element={
                <DoctorRouteGuard>
                  <Suspense fallback={<DoctorSuspenseFallback />}>
                    <DoctorPanel />
                  </Suspense>
                </DoctorRouteGuard>
              }
            />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
