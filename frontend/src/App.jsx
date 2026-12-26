import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import Layout from './components/Layout';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import FarmerRegisterPage from './pages/FarmerRegisterPage';
import FarmerForgotPinPage from './pages/FarmerForgotPinPage';
import ForceChangePinPage from './pages/ForceChangePinPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import FarmersPage from './pages/admin/FarmersPage';
import MilkCollectionPage from './pages/admin/MilkCollectionPage';
import RateChartPage from './pages/admin/RateChartPage';
import PaymentsPage from './pages/admin/PaymentsPage';
import FarmerLedgerPage from './pages/admin/FarmerLedgerPage';
import DispatchPage from './pages/admin/DispatchPage';
import ReportsPage from './pages/admin/ReportsPage';
import SettingsBackupPage from './pages/admin/SettingsBackupPage';

import FarmerDashboard from './pages/farmer/FarmerDashboard';
import FarmerMilkDetails from './pages/farmer/FarmerMilkDetails';
import FarmerPaymentsLedger from './pages/farmer/FarmerPaymentsLedger';
import FarmerProfile from './pages/farmer/FarmerProfile';

function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm font-semibold text-slate-500">
        {t('loading')}
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'farmer' && user.mustChangePin) {
    return <Navigate to="/change-pin" replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/farmer'} replace />;
  }
  return <Layout>{children}</Layout>;
}

function HomeRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <HomePage />;
  if (user.role === 'farmer' && user.mustChangePin) return <Navigate to="/change-pin" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/farmer'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<LoginPage defaultRole="admin" />} />
          <Route path="/farmer/login" element={<LoginPage defaultRole="farmer" />} />
          <Route path="/register" element={<FarmerRegisterPage />} />
          <Route path="/forgot-pin" element={<FarmerForgotPinPage />} />
          <Route path="/change-pin" element={<ForceChangePinPage />} />

          {/* Admin Portal Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/farmers"
            element={
              <ProtectedRoute role="admin">
                <FarmersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/collections"
            element={
              <ProtectedRoute role="admin">
                <MilkCollectionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rate-chart"
            element={
              <ProtectedRoute role="admin">
                <RateChartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute role="admin">
                <PaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/ledger"
            element={
              <ProtectedRoute role="admin">
                <FarmerLedgerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dispatch"
            element={
              <ProtectedRoute role="admin">
                <DispatchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute role="admin">
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute role="admin">
                <SettingsBackupPage />
              </ProtectedRoute>
            }
          />

          {/* Farmer Portal Routes */}
          <Route
            path="/farmer"
            element={
              <ProtectedRoute role="farmer">
                <FarmerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/milk"
            element={
              <ProtectedRoute role="farmer">
                <FarmerMilkDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/payments"
            element={
              <ProtectedRoute role="farmer">
                <FarmerPaymentsLedger />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/profile"
            element={
              <ProtectedRoute role="farmer">
                <FarmerProfile />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<HomeRoute />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </LanguageProvider>
    </ThemeProvider>
  );
}
