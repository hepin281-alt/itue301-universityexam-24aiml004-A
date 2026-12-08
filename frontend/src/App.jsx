import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import PatientDashboardPage from './pages/PatientDashboardPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import FoundationPreviewPage from './pages/FoundationPreviewPage';

export function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<PatientDashboardPage />} />
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route
            path="/my-appointments"
            element={<FoundationPreviewPage sectionTitle="My Appointments (Coming in Phase 04)" />}
          />
          <Route
            path="/doctor"
            element={<FoundationPreviewPage sectionTitle="Doctor Panel (Coming in Phase 04)" />}
          />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
