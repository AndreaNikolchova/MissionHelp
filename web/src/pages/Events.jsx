import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useLocationCtx } from '../location.jsx';
import { CATEGORY_INFO, STATUS_INFO, categoryIcon, categoryLabel } from '../constants.js';
import { CITIES } from '../cities.js';

const STATUS_OPTIONS = [
  { value: 'open', label: 'Отворени' },
  { value: 'assigned', label: 'Назначени' },
  { value: 'in_progress', label: 'В процес' },
  { value: 'completed', label: 'Завършени' },
  { value: '', label: 'Всички статуси' },
];

function buildQuery(obj) {
  const params = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== '' && v !== false && v != null) params.set(k, String(v));
  });
  return params;
}

export default function Events() {
  const { user } = useAuth();
  const isHelpSeeker = user?.role === 'elderly';
  const { coords, status: locStatus, error: locError, nearbyOnly, setNearbyOnly, radiusKm, refresh } =
    useLocationCtx();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    district: searchParams.get('district') || '',
    status: searchParams.get('status') || (isHelpSeeker ? '' : 'open'),
    verifiedOnly: searchParams.get('verifiedOnly') === 'true',
    from: searchParams.get('from') || '',
    to: searchParams.get('to') || '',
  });

  function setFilter(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function applyFilters(next = filters) {
    const params = buildQuery({
      ...next,
      verifiedOnly: next.verifiedOnly ? 'true' : '',
    });
    setSearchParams(params);
  }

  function resetFilters() {
    const cleared = {
      q: '',
      category: '',
      city: '',
      district: '',
      status: isHelpSeeker ? '' : 'open',
      verifiedOnly: false,
      from: '',
      to: '',
    };
    setFilters(cleared);
    setSearchParams({});
  }

  const isVerified = user?.role === 'admin' || user?.verificationLevel === 'verified';

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(searchParams);
    if (!isHelpSeeker && !params.get('status')) params.set('status', 'open');

    if (!isHelpSeeker && nearbyOnly && coords?.lat != null && coords?.lng != null) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
      params.set('radiusKm', String(radiusKm));
      params.set('nearbyOnly', 'true');
    } else {
      params.set('nearbyOnly', 'false');
    }

    api
      .get(`/events?${params.toString()}`, { auth: Boolean(localStorage.getItem('token')) })
      .then((d) => {
        const list = d.events || [];
        if (isHelpSeeker || isVerified) {
          setEvents(list);
        } else {
          setEvents(
            list.filter((ev) => !ev.requiresVerified && !CATEGORY_INFO[ev.category]?.sensitive)
          );
        }
      })
      .finally(() => setLoading(false));
  }, [searchParams, coords, nearbyOnly, radiusKm, isVerified, isHelpSeeker]);

  function onSubmit(e) {
    e.preventDefault();
    applyFilters();
  }

  return (
    <div className="container page">
      <div className="spread page-head">
        <div>
          <h1 className="title">{isHelpSeeker ? 'Моите заявки' : 'Заявки за помощ'}</h1>
          <p className="subtitle" style={{ margin: 0 }}>
            {isHelpSeeker
              ? 'Тук виждаш само твоите заявки и доброволците, които искат да помогнат.'
              : `Автоматично близо до теб — скриваме заявки извън ${radiusKm} км.`}
          </p>
        </div>
        {isHelpSeeker && (
          <Link to="/create" className="btn accent">+ Нова заявка</Link>
        )}
      </div>

      {!isHelpSeeker && (
        <div className={`alert ${locStatus === 'ready' && nearbyOnly ? 'success' : locStatus === 'error' || locStatus === 'denied' ? 'error' : 'info'}`} style={{ marginBottom: 14 }}>
          {locStatus === 'loading' && '📍 Взимаме локацията ти…'}
          {locStatus === 'ready' && nearbyOnly && (
            <>
              📍 Показваме заявки в радиус <b>{radiusKm} км</b> от теб.
              {' '}
              <button type="button" className="btn ghost sm" style={{ marginLeft: 8 }} onClick={() => setNearbyOnly(false)}>
                Покажи всички
              </button>
            </>
          )}
          {locStatus === 'ready' && !nearbyOnly && (
            <>
              Показваш всички заявки (без радиус).
              {' '}
              <button type="button" className="btn ghost sm" style={{ marginLeft: 8 }} onClick={() => setNearbyOnly(true)}>
                Само до {radiusKm} км
              </button>
            </>
          )}
          {(locStatus === 'error' || locStatus === 'denied') && (
            <>
              ⚠️ Няма достъп до локация{locError ? `: ${locError}` : ''}. Разреши GPS в браузъра.
              {' '}
              <button type="button" className="btn ghost sm" style={{ marginLeft: 8 }} onClick={refresh}>
                Опитай пак
              </button>
            </>
          )}
          {locStatus === 'idle' && '📍 Подготвяме локацията…'}
        </div>
      )}

      {isHelpSeeker && (
        <div className="alert info" style={{ marginBottom: 14 }}>
          Като човек, който търси помощ, не кандидатстваш по чужди заявки — управляваш своите и избираш доброволец.
        </div>
      )}

      <form className="card search-panel" onSubmit={onSubmit}>
        <div className="search-main">
          <input
            className="input"
            value={filters.q}
            onChange={(e) => setFilter('q', e.target.value)}
            placeholder={isHelpSeeker ? 'Търси в моите заявки…' : 'Търси по ключова дума…'}
          />
          <button className="btn" type="submit">Търси</button>
        </div>

        {!isHelpSeeker && (
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`filter-pill ${!filters.category ? 'is-active' : ''}`}
              onClick={() => {
                const next = { ...filters, category: '' };
                setFilters(next);
                applyFilters(next);
              }}
            >
              Всички
            </button>
            {Object.entries(CATEGORY_INFO)
              .filter(([, info]) => isVerified || !info.sensitive)
              .map(([key, info]) => (
              <button
                type="button"
                key={key}
                className={`filter-pill ${filters.category === key ? 'is-active' : ''}`}
                onClick={() => {
                  const next = { ...filters, category: key };
                  setFilters(next);
                  applyFilters(next);
                }}
              >
                {info.icon} {info.label}
              </button>
            ))}
          </div>
        )}

        <div className="filter-bar" style={{ marginTop: isHelpSeeker ? 0 : 12, marginBottom: 0 }}>
          {STATUS_OPTIONS.map((o) => (
            <button
              type="button"
              key={o.value || 'all'}
              className={`filter-pill ${filters.status === o.value ? 'is-active' : ''}`}
              onClick={() => {
                const next = { ...filters, status: o.value };
                setFilters(next);
                applyFilters(next);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>

        {!isHelpSeeker && (
          <>
            <button
              type="button"
              className="btn ghost sm"
              style={{ marginTop: 12 }}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              {showAdvanced ? '▾ Скрий подробна търсачка' : '▸ Подробна търсачка'}
            </button>

            {showAdvanced && (
              <div className="search-advanced">
                <div className="grid cols-3">
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Град</label>
                    <select className="select" value={filters.city} onChange={(e) => setFilter('city', e.target.value)}>
                      <option value="">Всички градове</option>
                      {CITIES.filter((c) => c !== 'Друг').map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Район / квартал</label>
                    <input
                      className="input"
                      value={filters.district}
                      onChange={(e) => setFilter('district', e.target.value)}
                      placeholder="напр. Лозенец"
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Статус</label>
                    <select className="select" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o.value || 'all'} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid cols-3" style={{ marginTop: 12 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>От дата</label>
                    <input className="input" type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>До дата</label>
                    <input className="input" type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
                  </div>
                  {isVerified && (
                    <div className="field" style={{ marginBottom: 0, display: 'flex', alignItems: 'flex-end' }}>
                      <label className="row" style={{ gap: 8, marginBottom: 10 }}>
                        <input
                          type="checkbox"
                          checked={filters.verifiedOnly}
                          onChange={(e) => setFilter('verifiedOnly', e.target.checked)}
                        />
                        Само със задължителна верификация
                      </label>
                    </div>
                  )}
                </div>
                <div className="row" style={{ marginTop: 14, flexWrap: 'wrap' }}>
                  <button className="btn" type="submit">Приложи филтрите</button>
                  <button className="btn ghost" type="button" onClick={resetFilters}>Изчисти</button>
                </div>
              </div>
            )}
          </>
        )}
      </form>

      <p className="muted" style={{ margin: '16px 0 12px' }}>
        {loading ? 'Зареждане…' : `${events.length} заявки`}
        {!isHelpSeeker && nearbyOnly && coords ? ` в радиус ${radiusKm} км` : ''}
      </p>

      {!loading && events.length === 0 ? (
        <div className="empty-state">
          <p className="muted">
            {isHelpSeeker
              ? 'Все още нямаш заявки. Създай първата.'
              : nearbyOnly && coords
                ? `Няма заявки в радиус ${radiusKm} км от теб.`
                : 'Няма заявки по тези критерии.'}
          </p>
          {!isHelpSeeker && nearbyOnly && (
            <button className="btn ghost" type="button" onClick={() => setNearbyOnly(false)}>
              Покажи всички заявки
            </button>
          )}
          {isHelpSeeker && <Link to="/create" className="btn" style={{ marginLeft: 8 }}>Създай заявка</Link>}
        </div>
      ) : (
        <div className="grid cols-3">
          {events.map((ev) => {
            const status = STATUS_INFO[ev.status];
            const applicants = ev.applicants || [];
            return (
              <Link key={ev._id} to={`/events/${ev._id}`} className="card event-tile">
                <div className="spread">
                  <span className="event-icon-wrap">{categoryIcon(ev.category)}</span>
                  <span className="badge" style={{ color: status?.color }}>
                    {status?.label || ev.status}
                  </span>
                </div>
                <h3>{ev.title}</h3>
                <p className="muted event-meta">
                  {categoryLabel(ev.category)} · {[ev.district, ev.city].filter(Boolean).join(', ') || 'без град'}
                  {ev.distanceKm != null ? ` · ${ev.distanceKm} км` : ''}
                </p>
                {ev.category === 'transport' && (ev.fromAddress || ev.toAddress) && (
                  <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
                    {ev.fromAddress || '?'} → {ev.toAddress || '?'}
                  </p>
                )}
                {ev.items?.length > 0 && (
                  <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
                    {ev.items.slice(0, 3).join(', ')}{ev.items.length > 3 ? '…' : ''}
                  </p>
                )}
                {isHelpSeeker && (
                  <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                    {applicants.length === 0
                      ? 'Все още няма кандидати'
                      : `${applicants.length} доброволе${applicants.length === 1 ? 'ц' : 'ци'} иска${applicants.length === 1 ? '' : 'т'} да помогне${applicants.length === 1 ? '' : 'ат'}`}
                  </p>
                )}
                {ev.requiresVerified && isVerified && !isHelpSeeker && (
                  <span className="badge amber">🔒 изисква верификация</span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
