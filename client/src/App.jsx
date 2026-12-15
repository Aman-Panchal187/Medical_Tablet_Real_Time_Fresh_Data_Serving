import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Home from './pages/Home.jsx';
import Interactions from './pages/Interactions.jsx';
import FoodInteractions from './pages/FoodInteractions.jsx';
import Feedback from './pages/Feedback.jsx';
import Navbar from './components/Navbar.jsx';

function FullScreenLoader() {
  return (
    <div className="center-screen">
      <div className="spinner" aria-label="Loading" />
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <>
      <div className="bg-glow" aria-hidden="true" />
      <Routes>
        <Route
          path="/"
          element={
            <Protected>
              <Navbar />
              <Home />
            </Protected>
          }
        />
        <Route
          path="/interactions"
          element={
            <Protected>
              <Navbar />
              <Interactions />
            </Protected>
          }
        />
        <Route
          path="/food-interactions"
          element={
            <Protected>
              <Navbar />
              <FoodInteractions />
            </Protected>
          }
        />
        <Route
          path="/feedback"
          element={
            <Protected>
              <Navbar />
              <Feedback />
            </Protected>
          }
        />
        <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><AuthPage mode="register" /></GuestOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
