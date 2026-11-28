import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';

const ROLE_LABELS = { volunteer: 'Доброволец', elderly: 'Търси помощ', admin: 'Админ' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api.get('/admin/users').then((d) => setUsers(d.users)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function changeRole(id, role) {
    setError('');
    try {
      await api.patch(`/admin/users/${id}`, { role });
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function remove(id) {
    if (!confirm('Сигурен ли си, че искаш да изтриеш този потребител?')) return;
    setError('');
    try {
      await api.del(`/admin/users/${id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading) return <p className="muted">Зареждане…</p>;

  return (
    <div>
      {error && <div className="alert error">{error}</div>}
      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Име</th>
              <th>Имейл</th>
              <th>Роля</th>
              <th>Верификация</th>
              <th>Град</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isMe = u.id === me?.id;
              return (
                <tr key={u.id}>
                  <td>
                    <b>{u.name}</b>
                    {isMe && <span className="badge" style={{ marginLeft: 8 }}>ти</span>}
                  </td>
                  <td className="muted">{u.email}</td>
                  <td>
                    {isMe ? (
                      <span className="badge">{ROLE_LABELS[u.role]}</span>
                    ) : (
                      <select
                        className="select"
                        value={u.role}
                        style={{ width: 'auto', padding: '4px 8px' }}
                        onChange={(e) => changeRole(u.id, e.target.value)}
                      >
                        {Object.entries(ROLE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td>
                    {u.verificationLevel === 'verified' ? (
                      <span className="badge green">✓ верифициран</span>
                    ) : (
                      <span className="badge gray">базов</span>
                    )}
                  </td>
                  <td>{u.city || '—'}</td>
                  <td>
                    {!isMe && u.role !== 'admin' && (
                      <button className="btn red sm" onClick={() => remove(u.id)}>Изтрий</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
