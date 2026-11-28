import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import VerifyFlow from '../components/VerifyFlow.jsx';
import { STATUS_INFO, categoryIcon, categoryLabel } from '../constants.js';

function VerificationCard({ user, onStart }) {
  const level = user.verificationLevel;
  const status = user.verificationStatus;

  if (level === 'verified') {
    return (
      <div className="card">
        <h3>Статус на профила</h3>
        <span className="badge green">✓ Верифициран доброволец</span>
        <p className="muted" style={{ marginTop: 10 }}>
          Можеш да кандидатстваш и за чувствителни задачи (превоз, покупки, почистване).
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3>Статус на профила</h3>
      {status === 'pending' ? (
        <>
          <span className="badge amber">⏳ Чака преглед</span>
          <p className="muted" style={{ marginTop: 10 }}>
            Заявката ти за верификация е приета и се преглежда.
          </p>
        </>
      ) : status === 'rejected' ? (
        <>
          <span className="badge red">✗ Отхвърлена</span>
          <p className="muted" style={{ marginTop: 10 }}>Опитай отново с по-ясни снимки.</p>
          <button type="button" className="btn sm" onClick={onStart}>Верифицирай отново</button>
        </>
      ) : (
        <>
          <span className="badge gray">Базов профил</span>
          <p className="muted" style={{ marginTop: 10 }}>
            Верифицирай се с лична карта + селфи, за да помагаш и с чувствителни задачи.
          </p>
          <button type="button" className="btn sm" onClick={onStart}>Верифицирай се с AI</button>
        </>
      )}
    </div>
  );
}

function EventRow({ ev, extra }) {
  const status = STATUS_INFO[ev.status];
  return (
    <Link to={`/events/${ev._id}`} className="spread" style={{ padding: '12px 0', borderBottom: '1px solid var(--border)', color: 'inherit', textDecoration: 'none' }}>
      <div className="row">
        <span style={{ fontSize: 22 }}>{categoryIcon(ev.category)}</span>
        <div>
          <b>{ev.title}</b>
          <div className="muted" style={{ fontSize: 13 }}>
            {categoryLabel(ev.category)}
            {extra ? ` · ${extra}` : ''}
          </div>
        </div>
      </div>
      <span className="badge" style={{ color: status.color }}>{status.label}</span>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [created, setCreated] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [showVerify, setShowVerify] = useState(location.hash === '#verify');
  const isHelpSeeker = user?.role === 'elderly';
  const isVolunteer = user?.role === 'volunteer';

  useEffect(() => {
    if (location.hash === '#verify' && isVolunteer && user?.verificationLevel !== 'verified') {
      setShowVerify(true);
    }
  }, [location.hash, isVolunteer, user?.verificationLevel]);

  useEffect(() => {
    if (user?.role === 'admin') return;
    if (isHelpSeeker) {
      api.get('/events/mine/created').then((d) => setCreated(d.events)).catch(() => {});
    }
    if (isVolunteer) {
      api.get('/events/mine/assigned').then((d) => setAssigned(d.events)).catch(() => {});
    }
  }, [user, isHelpSeeker, isVolunteer]);

  if (user?.role === 'admin') return <Navigate to="/admin" replace />;

  if (isVolunteer && showVerify && user.verificationLevel !== 'verified') {
    return (
      <div className="container page">
        <VerifyFlow onDone={() => setShowVerify(false)} />
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="title">Здравей, {user.name}! 👋</h1>
      <p className="subtitle">
        {isHelpSeeker ? 'Търсиш помощ' : 'Доброволец'} · {user.city || 'без град'}
      </p>

      <div className="grid cols-2">
        {isVolunteer ? (
          <VerificationCard user={user} onStart={() => setShowVerify(true)} />
        ) : (
          <div className="card">
            <h3>Как работи</h3>
            <p className="muted" style={{ marginTop: 0 }}>
              Създаваш заявки и избираш доброволец сред кандидатите. Не кандидатстваш по чужди заявки.
            </p>
            <Link to="/create" className="btn accent sm">+ Нова заявка</Link>
          </div>
        )}
        <div className="card">
          <h3>Данни за профила</h3>
          <div className="stack">
            <div className="spread"><span className="muted">Имейл</span><b>{user.email}</b></div>
            <div className="spread"><span className="muted">Телефон</span><b>{user.phone || '—'}</b></div>
            <div className="spread"><span className="muted">Завършени задачи</span><b>{user.completedTasks}</b></div>
          </div>
        </div>
      </div>

      {isHelpSeeker && (
        <div className="card" style={{ marginTop: 18 }}>
          <div className="spread">
            <h3 style={{ margin: 0 }}>Моите заявки</h3>
            <Link to="/create" className="btn sm">+ Нова</Link>
          </div>
          {created.length === 0 ? (
            <p className="muted">Нямаш създадени заявки.</p>
          ) : (
            created.map((ev) => (
              <EventRow
                key={ev._id}
                ev={ev}
                extra={
                  ev.applicants?.length
                    ? `${ev.applicants.length} кандидат${ev.applicants.length === 1 ? '' : 'и'}`
                    : 'няма кандидати'
                }
              />
            ))
          )}
        </div>
      )}

      {isVolunteer && (
        <div className="grid cols-2" style={{ marginTop: 18 }}>
          <div className="card">
            <div className="spread">
              <h3 style={{ margin: 0 }}>Отворени заявки</h3>
              <Link to="/events" className="btn sm">Разгледай</Link>
            </div>
            <p className="muted">Кандидатствай по заявки наблизо — създаването на заявки е само за хора, които търсят помощ.</p>
          </div>
          <div className="card">
            <h3>Моите задачи</h3>
            {assigned.length === 0 ? (
              <p className="muted">Нямаш назначени задачи.</p>
            ) : (
              assigned.map((ev) => <EventRow key={ev._id} ev={ev} />)
            )}
          </div>
        </div>
      )}
    </div>
  );
}
