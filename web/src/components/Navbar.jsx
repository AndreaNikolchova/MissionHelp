import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand brand-logo" aria-label="Мисия: Подкрепа — начало">
          <img src="/logo.png" alt="Мисия Подкрепа" className="brand-logo__img" />
        </Link>
        <div className="nav-links">
          <NavLink to="/events">{user?.role === 'elderly' ? 'Моите заявки' : 'Заявки'}</NavLink>
          {user?.role === 'elderly' && <NavLink to="/create">Нова заявка</NavLink>}
          {user && user.role !== 'admin' && <NavLink to="/dashboard">Моят профил</NavLink>}
          {user?.role === 'volunteer' && <NavLink to="/verify">Верификация</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Админ</NavLink>}
          {!user && <NavLink to="/login">Вход</NavLink>}
          {!user && (
            <Link to="/register" className="btn accent nav-cta">
              Регистрация
            </Link>
          )}
          {user && (
            <button type="button" className="btn nav-logout" onClick={handleLogout}>
              Изход
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
