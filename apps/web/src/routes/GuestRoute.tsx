import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const GuestRoute = () => {
  const { user, isAuthenticated } = useAuth();

  if (isAuthenticated && user) {
    switch (user.role) {
      case 'WORKER':
        return <Navigate to="/worker/dashboard" replace />;

      case 'RECRUITER':
        return <Navigate to="/recruiter/dashboard" replace />;

      case 'ADMIN':
        return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return <Outlet />;
};

export default GuestRoute;
