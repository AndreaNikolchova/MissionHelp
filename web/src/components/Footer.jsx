import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <img src="/logo.png" alt="" className="site-footer__logo" aria-hidden="true" />
          <div>
            <p className="site-footer__title">Мисия: Подкрепа</p>
            <p className="site-footer__tag">Помощ за възрастни хора — близо до теб.</p>
          </div>
        </div>

        <nav className="site-footer__nav" aria-label="Футър навигация">
          <Link to="/events">{user?.role === 'elderly' ? 'Моите заявки' : 'Заявки'}</Link>
          {!user && <Link to="/register">Регистрация</Link>}
          {!user && <Link to="/login">Вход</Link>}
          {user?.role === 'elderly' && <Link to="/create">Нова заявка</Link>}
          {user?.role === 'volunteer' && <Link to="/verify">Верификация</Link>}
          {user && user.role !== 'admin' && <Link to="/dashboard">Профил</Link>}
        </nav>

        <p className="site-footer__copy">© {year} Мисия: Подкрепа</p>
      </div>
    </footer>
  );
}
