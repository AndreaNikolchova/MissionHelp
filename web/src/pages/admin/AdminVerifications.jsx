import { useEffect, useState } from 'react';
import { api, SERVER_URL } from '../../api.js';

export default function AdminVerifications() {
  const [verifications, setVerifications] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    const q = filter ? `?status=${filter}` : '';
    api.get(`/admin/verifications${q}`).then((d) => setVerifications(d.verifications)).finally(() => setLoading(false));
  }

  useEffect(load, [filter]);

  async function review(id, decision) {
    await api.post(`/admin/verifications/${id}/review`, { decision });
    load();
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        {['pending', 'approved', 'rejected', ''].map((f) => (
          <button key={f || 'all'} className={`btn sm ${filter === f ? '' : 'ghost'}`} onClick={() => setFilter(f)}>
            {f === 'pending' ? 'Чакащи' : f === 'approved' ? 'Одобрени' : f === 'rejected' ? 'Отхвърлени' : 'Всички'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted">Зареждане…</p>
      ) : verifications.length === 0 ? (
        <div className="card center"><p className="muted">Няма заявки в тази категория.</p></div>
      ) : (
        <div className="grid cols-2">
          {verifications.map((v) => (
            <div key={v._id} className="card">
              <div className="spread">
                <b>{v.user?.name || 'Непознат'}</b>
                <span className={`badge ${v.status === 'approved' ? 'green' : v.status === 'rejected' ? 'red' : 'amber'}`}>
                  {v.status === 'approved' ? 'Одобрена' : v.status === 'rejected' ? 'Отхвърлена' : 'Чака'}
                </span>
              </div>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 12px' }}>{v.user?.email}</p>

              <div className="grid cols-2">
                <div>
                  <span className="muted" style={{ fontSize: 12 }}>Лична карта</span>
                  <img src={`${SERVER_URL}${v.idCardImageUrl}`} alt="лична карта" style={{ width: '100%', borderRadius: 8, marginTop: 4 }} />
                </div>
                <div>
                  <span className="muted" style={{ fontSize: 12 }}>Селфи</span>
                  <img src={`${SERVER_URL}${v.selfieImageUrl}`} alt="селфи" style={{ width: '100%', borderRadius: 8, marginTop: 4 }} />
                </div>
              </div>

              <div className="stack" style={{ margin: '12px 0', fontSize: 14 }}>
                <div className="spread"><span className="muted">Съвпадение лица</span><b>{Math.round((v.faceMatch?.score || 0) * 100)}% {v.faceMatch?.matched ? '✓' : '✗'}</b></div>
                <div className="spread"><span className="muted">ЕГН</span><b>{v.ocr?.egn || '—'} {v.egnValid ? '✓' : ''}</b></div>
                <div className="spread"><span className="muted">Име (OCR)</span><b>{v.ocr?.fullName || '—'}</b></div>
                <div className="spread"><span className="muted">Решение</span><b>{v.decisionMethod === 'auto' ? '🤖 авто' : v.decisionMethod === 'manual' ? '👤 ръчно' : '—'}</b></div>
              </div>

              {v.status === 'pending' && (
                <div className="row">
                  <button className="btn green sm" style={{ flex: 1 }} onClick={() => review(v._id, 'approve')}>✓ Одобри</button>
                  <button className="btn red sm" style={{ flex: 1 }} onClick={() => review(v._id, 'reject')}>✗ Отхвърли</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
