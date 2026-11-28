import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      // Админ винаги отива в админ панела; останалите — там, откъдето идват, или в профила.
      const dest = user.role === 'admin' ? '/admin' : location.state?.from || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page">
      <div className="auth-wrap card">
        <h1 className="title">Вход</h1>
        <p className="subtitle">Влез в профила си, за да продължиш.</p>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Имейл</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label>Парола</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn block" disabled={loading}>
            {loading ? 'Влизане…' : 'Вход'}
          </button>
        </form>
        <p className="center muted" style={{ marginTop: 16 }}>
          Нямаш профил? <Link to="/register">Регистрирай се</Link>
        </p>
      </div>
    </div>
  );
}
