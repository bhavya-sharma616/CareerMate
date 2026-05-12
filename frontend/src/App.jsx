import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { Toaster } from 'react-hot-toast';

import {
  AuthProvider,
  useAuth,
} from './context/AuthContext';

import Navbar from './components/Navbar';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import UploadResume from './pages/UploadResume';
import ResumeAnalysis from './pages/ResumeAnalysis';
import CareerRoadmap from './pages/CareerRoadmap';
import JobBoard from './pages/JobBoard';
import Profile from './pages/Profile';

/**
 * Protected routes
 */
const ProtectedRoute = ({
  children,
}) => {
  const { user, loading } =
    useAuth();

  /**
   * Wait for auth restore
   */
  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent:
            'center',
          height: '100vh',
        }}
      >
        <div
          className="spinner"
          style={{
            width: 40,
            height: 40,
          }}
        />
      </div>
    );
  }

  /**
   * Not logged in
   */
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  /**
   * Logged in
   */
  return children;
};

/**
 * Guest routes
 */
const GuestRoute = ({
  children,
}) => {
  const { user, loading } =
    useAuth();

  /**
   * Wait for auth restore
   */
  if (loading) return null;

  /**
   * Already logged in
   */
  if (user) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  return children;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <>
      <Navbar />

      <Routes>
        {/* Landing */}
        <Route
          path="/"
          element={
            user ? (
              <Navigate
                to="/dashboard"
                replace
              />
            ) : (
              <Landing />
            )
          }
        />

        {/* Auth */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        <Route
          path="/register"
          element={
            <GuestRoute>
              <Register />
            </GuestRoute>
          }
        />

        {/* Protected */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/upload"
          element={
            <ProtectedRoute>
              <UploadResume />
            </ProtectedRoute>
          }
        />

        <Route
          path="/resume/:id"
          element={
            <ProtectedRoute>
              <ResumeAnalysis />
            </ProtectedRoute>
          }
        />

        <Route
          path="/roadmap/:id"
          element={
            <ProtectedRoute>
              <CareerRoadmap />
            </ProtectedRoute>
          }
        />

        <Route
          path="/jobs"
          element={
            <ProtectedRoute>
              <JobBoard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={
            <Navigate
              to={
                user
                  ? '/dashboard'
                  : '/'
              }
              replace
            />
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />

        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background:
                'var(--bg-card)',
              color:
                'var(--text-primary)',
              border:
                '1px solid var(--bg-border)',
              fontFamily:
                'var(--font-body)',
              fontSize: '14px',
            },

            success: {
              iconTheme: {
                primary:
                  'var(--accent-green)',
                secondary:
                  'var(--bg-card)',
              },
            },

            error: {
              iconTheme: {
                primary:
                  'var(--accent-red)',
                secondary:
                  'var(--bg-card)',
              },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}