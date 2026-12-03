import { Navigate } from 'react-router-dom';
import { getStoredUser } from '../lib/roles';

/**
 * ProtectedRoute — wraps a page component and redirects signed-out users to login.
 */
function ProtectedRoute({ element }) {
  const user = getStoredUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return element;
}

export default ProtectedRoute;
