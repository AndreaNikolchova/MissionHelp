import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';

const STAT_LABELS = {
  users: 'Потребители',
  volunteers: 'Доброволци',
  verified: 'Верифицирани',
  events: 'Заявки общо',
  openEvents: 'Отворени заявки',
  pendingVerifs: 'Чакащи верификации',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/admin/stats').then((d) => setStats(d.stats)).catch(() => {});
  }, []);

  if (!stats) return <p className="muted">Зареждане…</p>;

  return (
    <div>
      <div className="grid cols-3">
        {Object.entries(STAT_LABELS).map(([key, label]) => (
          <div key={key} className="card stat">
            <div className="num">{stats[key]}</div>
            <div className="lbl">{label}</div>
          </div>
        ))}
      </div>
      {stats.pendingVerifs > 0 && (
        <div className="alert info" style={{ marginTop: 18 }}>
          Имаш <b>{stats.pendingVerifs}</b> чакащи верификации за преглед.{' '}
          <Link to="/admin/verifications">Прегледай →</Link>
        </div>
      )}
    </div>
  );
}
