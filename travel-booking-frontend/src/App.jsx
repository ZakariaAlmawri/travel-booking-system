import React, { useState, useEffect } from 'react'; // Add useEffect

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Components
import LoginPage from './components/LoginPage';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import AccountantDashboard from './components/AccountantDashboard';
import POSDashboard from './components/POSDashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // Add a loading state

  // NEW: Check for user session on initial load
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false); // Finished checking
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    // Clear local storage on logout
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
  };


  const renderDashboard = () => {
    if (!user) return <Navigate to="/login" />;

    switch (user.role) {
      case 'super_admin':
        return <SuperAdminDashboard user={user} onLogout={handleLogout} />;
      case 'supervisor':
        return <SupervisorDashboard user={user} onLogout={handleLogout} />;
      case 'accountant':
        return <AccountantDashboard user={user} onLogout={handleLogout} />;
      case 'pos_agent':
        return <POSDashboard user={user} onLogout={handleLogout} />;
      default:
        return <Navigate to="/login" />;
    }
  };
   if (loading) {
    return <div>Loading...</div>; // Or a spinner component
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route 
            path="/login" 
            element={
              user ? <Navigate to="/dashboard" /> : <LoginPage onLogin={handleLogin} />
            } 
          />
          <Route 
            path="/dashboard" 
            element={renderDashboard()} 
          />
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

