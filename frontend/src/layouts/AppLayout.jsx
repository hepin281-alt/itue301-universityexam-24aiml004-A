import React, { useState } from 'react';
import NavBar from '../components/layout/NavBar';
import Sidebar from '../components/layout/Sidebar';
import { useAuth } from '../context/AuthContext';

export function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { token } = useAuth();
  const isAuthenticated = Boolean(token);

  return (
    <div className="app-shell">
      <NavBar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      <div className="app-body">
        {isAuthenticated && (
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        )}
        <main className={isAuthenticated ? 'app-main' : 'app-main app-main-auth'}>
          <div className={isAuthenticated ? 'main-container' : 'auth-container'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
