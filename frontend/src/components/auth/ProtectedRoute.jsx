import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';

export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
