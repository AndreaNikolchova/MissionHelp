import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { STATUS_INFO, categoryIcon, categoryLabel } from '../constants.js';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState('');

  function load() {
    return api
      .get(`/events/${id}`, { auth: Boolean(localStorage.getItem('token')) })
      .then((d) => setEvent(d.event));
  }

  useEffect(() => {
    setLoading(true);
    setErr('');
    load()
      .catch((e) => {
        setEvent(null);
        if (e.data?.needsVerification) {
          setErr('Тази заявка изисква верифициран профил.');
        } else {
          setErr(e.message || 'Заявката не е намерена.');
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function apply() {
    setErr('');
    setMsg(null);
    try {
      const d = await api.post(`/events/${id}/apply`);
      setMsg(d.message);
      await load();
    } catch (e) {
      if (e.data?.needsVerification) {
        setErr('Тази заявка изисква верифициран профил. Пренасочваме те към верификация…');
        setTimeout(() => navigate('/dashboard#verify'), 1500);
      } else {
        setErr(e.message);
      }
    }
  }

  async function assign(volunteerId) {
    await api.post(`/events/${id}/assign`, { volunteerId });
    await load();
  }

  async function changeStatus(status) {
    await api.patch(`/events/${id}/status`, { status });
    await load();
  }

  if (loading) return <div className="container page"><p className="muted">Зареждане…</p></div>;
  if (!event) {
    return (
      <div className="container page">
        <Link to="/events" className="muted">← Назад към заявките</Link>
        <div className="alert error" style={{ marginTop: 14 }}>
          {err || 'Заявката не е намерена.'}
        </div>
        {err?.includes('верифициран') && (
          <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            {user ? (
              <Link to="/dashboard#verify" className="btn accent">Верифицирай профила</Link>
            ) : (
              <Link to="/login" className="btn accent">Влез / регистрирай се</Link>
            )}
            <Link to="/events" className="btn ghost">Към отворените заявки</Link>
          </div>
        )}
      </div>
    );
  }

  const status = STATUS_INFO[event.status];
  const isOwner = user && event.createdBy?._id === user.id;
  const hasApplied = user && event.applicants?.some((a) => a._id === user.id);
  const isAssigned = user && event.assignedVolunteer?._id === user.id;

  return (
    <div className="container page">
      <Link to="/events" className="muted">← Назад към заявките</Link>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="spread">
          <div className="row">
            <span className="event-icon">{categoryIcon(event.category)}</span>
            <div>
              <h1 className="title" style={{ margin: 0 }}>{event.title}</h1>
              <p className="muted" style={{ margin: 0 }}>{categoryLabel(event.category)}</p>
            </div>
          </div>
          <span className="badge" style={{ color: status.color }}>{status.label}</span>
        </div>

        {event.requiresVerified && (
          <div className="alert info" style={{ marginTop: 16 }}>
            🔒 Тази заявка изисква <b>верифициран профил</b> (лична карта + лице).
          </div>
        )}

        {event.description && <p style={{ marginTop: 16 }}>{event.description}</p>}

        <div className="grid cols-2" style={{ marginTop: 16 }}>
          <div className="stack">
            <span className="muted">Град</span>
            <b>{event.city || '—'}</b>
          </div>
          <div className="stack">
            <span className="muted">Район</span>
            <b>{event.district || '—'}</b>
          </div>
          {event.category === 'transport' ? (
            <>
              <div className="stack">
                <span className="muted">Начална точка</span>
                <b>{event.fromAddress || '—'}</b>
              </div>
              <div className="stack">
                <span className="muted">Крайна точка</span>
                <b>{event.toAddress || '—'}</b>
              </div>
            </>
          ) : (
            <div className="stack">
              <span className="muted">Адрес</span>
              <b>{event.address || '—'}</b>
            </div>
          )}
          <div className="stack">
            <span className="muted">Създадена от</span>
            <b>{event.createdBy?.name || '—'}</b>
          </div>
          <div className="stack">
            <span className="muted">Кога</span>
            <b>{event.scheduledAt ? new Date(event.scheduledAt).toLocaleString('bg-BG') : 'по договаряне'}</b>
          </div>
          {event.details?.passengers != null && (
            <div className="stack">
              <span className="muted">Пътници</span>
              <b>{event.details.passengers}</b>
            </div>
          )}
          {event.details?.store && (
            <div className="stack">
              <span className="muted">Магазин</span>
              <b>{event.details.store}</b>
            </div>
          )}
          {event.details?.rooms && (
            <div className="stack">
              <span className="muted">Почистване</span>
              <b>{event.details.rooms}</b>
            </div>
          )}
          {event.details?.volunteersNeeded != null && (
            <div className="stack">
              <span className="muted">Нужни доброволци</span>
              <b>{event.details.volunteersNeeded}</b>
            </div>
          )}
        </div>

        {event.items?.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <span className="muted">{event.category === 'donation' ? 'Дарения' : 'Списък'}</span>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              {event.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {err && <div className="alert error" style={{ marginTop: 16 }}>{err}</div>}
        {msg && <div className="alert success" style={{ marginTop: 16 }}>{msg}</div>}

        {/* Действия за доброволец */}
        {user?.role === 'volunteer' && !isOwner && event.status === 'open' && (
          <div style={{ marginTop: 20 }}>
            {hasApplied ? (
              <span className="badge green">✓ Вече си кандидатствал</span>
            ) : (
              <button className="btn" onClick={apply}>Кандидатствай като доброволец</button>
            )}
          </div>
        )}

        {user?.role === 'elderly' && !isOwner && (
          <div className="alert info" style={{ marginTop: 20 }}>
            Като човек, който търси помощ, виждаш само собствените си заявки.
          </div>
        )}

        {!user && event.status === 'open' && (
          <div style={{ marginTop: 20 }}>
            <Link to="/login" className="btn">Влез като доброволец, за да кандидатстваш</Link>
          </div>
        )}

        {/* Статус действия за назначения доброволец */}
        {isAssigned && event.status === 'assigned' && (
          <button className="btn green" style={{ marginTop: 20 }} onClick={() => changeStatus('in_progress')}>
            Започни задачата
          </button>
        )}
        {isAssigned && event.status === 'in_progress' && (
          <button className="btn green" style={{ marginTop: 20 }} onClick={() => changeStatus('completed')}>
            Отбележи като завършена
          </button>
        )}
      </div>

      {/* Панел за създателя: кандидати */}
      {isOwner && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3>Кандидати ({event.applicants?.length || 0})</h3>
          {(!event.applicants || event.applicants.length === 0) && (
            <p className="muted">Все още няма кандидати.</p>
          )}
          {event.applicants?.map((a) => (
            <div key={a._id} className="spread" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="row">
                <b>{a.name}</b>
                {a.verificationLevel === 'verified' && <span className="badge green">✓ верифициран</span>}
              </div>
              {event.status === 'open' && (
                <button className="btn sm" onClick={() => assign(a._id)}>Избери</button>
              )}
              {event.assignedVolunteer?._id === a._id && <span className="badge">избран</span>}
            </div>
          ))}
          {event.status !== 'cancelled' && event.status !== 'completed' && (
            <button className="btn red sm" style={{ marginTop: 14 }} onClick={() => changeStatus('cancelled')}>
              Откажи заявката
            </button>
          )}
        </div>
      )}
    </div>
  );
}
