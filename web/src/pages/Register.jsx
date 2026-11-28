import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    role: 'volunteer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page">
      <div className="auth-wrap card">
        <h1 className="title">Регистрация</h1>
        <p className="subtitle">Създай профил за няколко секунди.</p>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Как искаш да ползваш платформата?</label>
            <div className="row">
              <label className="row" style={{ gap: 6 }}>
                <input type="radio" name="role" checked={form.role === 'volunteer'} onChange={() => setForm((f) => ({ ...f, role: 'volunteer' }))} />
                Доброволец
              </label>
              <label className="row" style={{ gap: 6 }}>
                <input type="radio" name="role" checked={form.role === 'elderly'} onChange={() => setForm((f) => ({ ...f, role: 'elderly' }))} />
                Търся помощ
              </label>
            </div>
          </div>
          <div className="field">
            <label>Име</label>
            <input className="input" value={form.name} onChange={update('name')} required />
          </div>
          <div className="field">
            <label>Имейл</label>
            <input className="input" type="email" value={form.email} onChange={update('email')} required />
          </div>
          <div className="field">
            <label>Парола</label>
            <input className="input" type="password" value={form.password} onChange={update('password')} required minLength={6} />
          </div>
          <div className="grid cols-2">
            <div className="field">
              <label>Телефон</label>
              <input className="input" value={form.phone} onChange={update('phone')} />
            </div>
            <div className="field">
              <label>Град</label>
              <input className="input" value={form.city} onChange={update('city')} />
            </div>
          </div>
          <button className="btn block" disabled={loading}>
            {loading ? 'Създаване…' : 'Създай профил'}
          </button>
        </form>
        <p className="center muted" style={{ marginTop: 16 }}>
          Вече имаш профил? <Link to="/login">Влез</Link>
        </p>
      </div>
    </div>
  );
}
