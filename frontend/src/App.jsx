import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import FoundationPreviewPage from './pages/FoundationPreviewPage';

export function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route
            path="/"
            element={<FoundationPreviewPage sectionTitle="MediSlot Design Foundation" />}
          />
          <Route
            path="/book"
            element={<FoundationPreviewPage sectionTitle="Book Appointment (Coming in Phase 02+)" />}
          />
          <Route
            path="/my-appointments"
            element={<FoundationPreviewPage sectionTitle="My Appointments (Coming in Phase 02+)" />}
          />
          <Route
            path="/doctor"
            element={<FoundationPreviewPage sectionTitle="Doctor Panel (Coming in Phase 02+)" />}
          />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
