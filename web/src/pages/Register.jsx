import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { CITIES } from '../cities.js';

function normalizeBgPhone(raw) {
  let s = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00359')) s = `0${s.slice(5)}`;
  else if (s.startsWith('+359')) s = `0${s.slice(4)}`;
  else if (s.startsWith('359') && s.length >= 12) s = `0${s.slice(3)}`;
  return s;
}

function isValidBgPhone(raw) {
  return /^0(87|88|89|98)\d{7}$/.test(normalizeBgPhone(raw));
}

function isValidPersonName(value) {
  const s = String(value || '').trim();
  if (s.length < 2 || s.length > 50) return false;
  return /^[\p{L}][\p{L}\s'\-]*$/u.test(s);
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    cityOther: '',
    role: 'volunteer',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function update(key) {
    return (e) => {
      const value = e.target.value;
      setForm((f) => ({ ...f, [key]: value }));
      setFieldErrors((fe) => ({ ...fe, [key]: '' }));
    };
  }

  function validate() {
    const errs = {};
    if (!isValidPersonName(form.firstName)) errs.firstName = 'Въведи валидно име (поне 2 букви)';
    if (!isValidPersonName(form.lastName)) errs.lastName = 'Въведи валидна фамилия (поне 2 букви)';
    if (!form.email.trim()) errs.email = 'Имейлът е задължителен';
    if (!form.password || form.password.length < 6) errs.password = 'Паролата трябва да е поне 6 символа';
    if (!form.phone.trim()) errs.phone = 'Телефонът е задължителен';
    else if (!isValidBgPhone(form.phone)) {
      errs.phone = 'Невалиден мобилен номер (напр. 0888123456)';
    }
    if (!form.city) errs.city = 'Избери град';
    else if (form.city === 'Друг' && form.cityOther.trim().length < 2) {
      errs.cityOther = 'Въведи име на града';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city,
        cityOther: form.cityOther.trim(),
        role: form.role,
      };
      const user = await register(payload);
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
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit} noValidate>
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

          <div className="grid cols-2">
            <div className="field">
              <label>Име *</label>
              <input
                className="input"
                value={form.firstName}
                onChange={update('firstName')}
                required
                autoComplete="given-name"
                placeholder="напр. Мария"
              />
              {fieldErrors.firstName && <p className="field-error">{fieldErrors.firstName}</p>}
            </div>
            <div className="field">
              <label>Фамилия *</label>
              <input
                className="input"
                value={form.lastName}
                onChange={update('lastName')}
                required
                autoComplete="family-name"
                placeholder="напр. Иванова"
              />
              {fieldErrors.lastName && <p className="field-error">{fieldErrors.lastName}</p>}
            </div>
          </div>

          <div className="field">
            <label>Имейл *</label>
            <input className="input" type="email" value={form.email} onChange={update('email')} required autoComplete="email" />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>
          <div className="field">
            <label>Парола *</label>
            <input className="input" type="password" value={form.password} onChange={update('password')} required minLength={6} autoComplete="new-password" />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
          </div>

          <div className="field">
            <label>Мобилен телефон *</label>
            <input
              className="input"
              type="tel"
              value={form.phone}
              onChange={update('phone')}
              required
              inputMode="tel"
              placeholder="0888 123 456"
              autoComplete="tel"
            />
            {fieldErrors.phone ? (
              <p className="field-error">{fieldErrors.phone}</p>
            ) : (
              <p className="field-hint">Български мобилен: 087 / 088 / 089 / 098…</p>
            )}
          </div>

          <div className="field">
            <label>Град *</label>
            <select className="select" value={form.city} onChange={update('city')} required>
              <option value="">Избери град</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {fieldErrors.city && <p className="field-error">{fieldErrors.city}</p>}
          </div>

          {form.city === 'Друг' && (
            <div className="field">
              <label>Име на града *</label>
              <input className="input" value={form.cityOther} onChange={update('cityOther')} required placeholder="Въведи град" />
              {fieldErrors.cityOther && <p className="field-error">{fieldErrors.cityOther}</p>}
            </div>
          )}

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
