import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="container page">
      <h1 className="title">Админ панел</h1>
      <p className="subtitle">Управление на потребители, верификации и заявки.</p>
      <div className="admin-layout">
        <aside className="admin-side">
          <NavLink to="/admin" end>📊 Табло</NavLink>
          <NavLink to="/admin/verifications">🪪 Верификации</NavLink>
          <NavLink to="/admin/users">👥 Потребители</NavLink>
          <NavLink to="/admin/events">📋 Заявки</NavLink>
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
