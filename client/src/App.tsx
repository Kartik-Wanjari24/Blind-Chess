import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import CreateMatchPage from './pages/CreateMatchPage';
import JoinMatchPage from './pages/JoinMatchPage';
import BotMatchSetupPage from './pages/BotMatchSetupPage';
import MatchLobbyPage from './pages/MatchLobbyPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import NotFoundPage from './pages/NotFoundPage';
import DesignSystemShowcase from './pages/DesignSystemShowcase';

function App() {
  const isDevelopment = import.meta.env.MODE === 'development';

  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/match/create" element={<CreateMatchPage />} />
              <Route path="/match/join" element={<JoinMatchPage />} />
              <Route path="/match/bot/setup" element={<BotMatchSetupPage />} />
              <Route path="/match/:id" element={<MatchLobbyPage />} />
              <Route element={<MainLayout />}>
                <Route path="/home" element={<HomePage />} />
                {isDevelopment && (
                  <Route path="/dev/design-system" element={<DesignSystemShowcase />} />
                )}
              </Route>
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
