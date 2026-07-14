import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, UserRole } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ComplaintDetails } from './pages/citizen/ComplaintDetails';
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { Analytics } from './pages/officer/Analytics';
import { MapGIS } from './pages/officer/MapGIS';
import { ResponderDashboard } from './pages/responder/ResponderDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import './App.css';

// Route Guard to restrict access to authenticated users with specific roles
const PrivateRoute: React.FC<{ children: React.ReactNode; allowedRoles?: UserRole[] }> = ({ 
  children, 
  allowedRoles 
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-govblue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    // Save current path to redirect after login if needed
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If authenticated but unauthorized, redirect to their default home
    if (user.role === 'CITIZEN') return <Navigate to="/citizen/dashboard" replace />;
    if (user.role === 'OFFICER') return <Navigate to="/officer/dashboard" replace />;
    if (user.role === 'RESPONDER') return <Navigate to="/responder/dashboard" replace />;
    if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Citizen Routes */}
          <Route 
            path="/citizen/dashboard" 
            element={
              <PrivateRoute allowedRoles={['CITIZEN']}>
                <CitizenDashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/citizen/track/:id" 
            element={
              <PrivateRoute>
                <ComplaintDetails />
              </PrivateRoute>
            } 
          />

          {/* Officer Routes */}
          <Route 
            path="/officer/dashboard" 
            element={
              <PrivateRoute allowedRoles={['OFFICER']}>
                <OfficerDashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/officer/analytics" 
            element={
              <PrivateRoute allowedRoles={['OFFICER']}>
                <Analytics />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/officer/map" 
            element={
              <PrivateRoute allowedRoles={['OFFICER']}>
                <MapGIS />
              </PrivateRoute>
            } 
          />

          {/* Department Responder Routes */}
          <Route 
            path="/responder/dashboard" 
            element={
              <PrivateRoute allowedRoles={['RESPONDER']}>
                <ResponderDashboard />
              </PrivateRoute>
            } 
          />

          {/* Super Admin Routes */}
          <Route 
            path="/admin/dashboard" 
            element={
              <PrivateRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </PrivateRoute>
            } 
          />

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
