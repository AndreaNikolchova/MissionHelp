import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { CATEGORY_INFO, STATUS_INFO, categoryIcon, categoryLabel } from '../../constants.js';

function toLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api.get('/admin/events').then((d) => setEvents(d.events)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  function openEdit(ev) {
    setError('');
    setEditing(ev);
    setForm({
      title: ev.title || '',
      description: ev.description || '',
      category: ev.category || 'companionship',
      city: ev.city || '',
      address: ev.address || '',
      scheduledAt: toLocalInput(ev.scheduledAt),
      status: ev.status || 'open',
    });
  }

  function closeEdit() {
    setEditing(null);
    setForm(null);
    setError('');
  }

  function update(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editing || !form) return;
    setSaving(true);
    setError('');
    try {
      await api.patch(`/admin/events/${editing._id}`, {
        title: form.title,
        description: form.description,
        category: form.category,
        city: form.city,
        address: form.address,
        scheduledAt: form.scheduledAt || null,
        status: form.status,
      });
      closeEdit();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!confirm('Изтриване на заявката?')) return;
    await api.del(`/admin/events/${id}`);
    if (editing?._id === id) closeEdit();
    load();
  }

  if (loading) return <p className="muted">Зареждане…</p>;

  return (
    <div>
      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Заявка</th>
              <th>Категория</th>
              <th>Създал</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev._id}>
                <td><Link to={`/events/${ev._id}`}><b>{ev.title}</b></Link></td>
                <td>{categoryIcon(ev.category)} {categoryLabel(ev.category)}</td>
                <td className="muted">{ev.createdBy?.name || '—'}</td>
                <td>
                  <span className="badge" style={{ color: STATUS_INFO[ev.status]?.color }}>
                    {STATUS_INFO[ev.status]?.label || ev.status}
                  </span>
                </td>
                <td>
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button className="btn ghost sm" onClick={() => openEdit(ev)}>Редактирай</button>
                    <button className="btn red sm" onClick={() => remove(ev._id)}>Изтрий</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && form && (
        <div className="card" style={{ marginTop: 18 }}>
          <div className="spread">
            <h3 style={{ margin: 0 }}>Редакция на заявка</h3>
            <button className="btn ghost sm" type="button" onClick={closeEdit}>Затвори</button>
          </div>
          {error && <div className="alert error" style={{ marginTop: 12 }}>{error}</div>}
          <form onSubmit={saveEdit} style={{ marginTop: 12 }}>
            <div className="field">
              <label>Заглавие</label>
              <input className="input" value={form.title} onChange={update('title')} required />
            </div>
            <div className="field">
              <label>Описание</label>
              <textarea className="textarea" value={form.description} onChange={update('description')} />
            </div>
            <div className="grid cols-2">
              <div className="field">
                <label>Категория</label>
                <select className="select" value={form.category} onChange={update('category')}>
                  {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                    <option key={key} value={key}>{info.icon} {info.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Статус</label>
                <select className="select" value={form.status} onChange={update('status')}>
                  {Object.entries(STATUS_INFO).map(([key, info]) => (
                    <option key={key} value={key}>{info.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid cols-2">
              <div className="field">
                <label>Град</label>
                <input className="input" value={form.city} onChange={update('city')} />
              </div>
              <div className="field">
                <label>Адрес</label>
                <input className="input" value={form.address} onChange={update('address')} />
              </div>
            </div>
            <div className="field">
              <label>Кога</label>
              <input className="input" type="datetime-local" value={form.scheduledAt} onChange={update('scheduledAt')} />
            </div>
            <div className="row">
              <button className="btn" disabled={saving}>{saving ? 'Запис…' : 'Запази промените'}</button>
              <button className="btn red" type="button" onClick={() => remove(editing._id)}>Изтрий заявката</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
