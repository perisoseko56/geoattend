import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { AttendanceProvider } from './context/AttendanceContext';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { MarkAttendance } from './pages/MarkAttendance';
import { History } from './pages/History';
import { Analytics } from './pages/Analytics';
// Protected Route wrapper
function ProtectedRoute({ children }: {children: React.ReactNode;}) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route
        path="/"
        element={
        isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
        } />
      

      <Route
        path="/dashboard"
        element={
        <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
      

      <Route
        path="/mark-attendance"
        element={
        <ProtectedRoute>
            <MarkAttendance />
          </ProtectedRoute>
        } />
      

      <Route
        path="/history"
        element={
        <ProtectedRoute>
            <History />
          </ProtectedRoute>
        } />
      

      <Route
        path="/analytics"
        element={
        <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        } />
      

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>);

}
export function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <AttendanceProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AttendanceProvider>
      </LocationProvider>
    </AuthProvider>);

}