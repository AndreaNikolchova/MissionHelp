import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function ProtectedRoute({ children, role, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page center">
        <p className="muted">Зареждане…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const allowed = roles || (role ? [role] : null);
  if (allowed && !allowed.includes(user.role)) {
    return (
      <div className="container page">
        <div className="alert error">Нямаш достъп до тази страница.</div>
        <p className="muted" style={{ marginTop: 12 }}>
          <Link to="/dashboard">Към профила</Link>
          {' · '}
          <Link to="/events">Към заявките</Link>
        </p>
      </div>
    );
  }

  return children;
}
