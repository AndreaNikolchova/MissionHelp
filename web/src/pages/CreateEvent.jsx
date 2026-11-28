import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { CATEGORY_INFO } from '../constants.js';
import { CITIES } from '../cities.js';

const emptyForm = {
  title: '',
  description: '',
  category: 'shopping',
  address: '',
  city: '',
  district: '',
  scheduledAt: '',
  fromAddress: '',
  toAddress: '',
  items: [''],
  passengers: '',
  store: '',
  rooms: '',
  volunteersNeeded: '',
  durationHours: '',
  cityOther: '',
};

export default function CreateEvent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({
    ...emptyForm,
    city: user?.city || '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const selected = CATEGORY_INFO[form.category];

  function update(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function setCategory(category) {
    setForm((f) => ({ ...f, category }));
  }

  function updateItem(index, value) {
    setForm((f) => {
      const items = [...f.items];
      items[index] = value;
      return { ...f, items };
    });
  }

  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, ''] }));
  }

  function removeItem(index) {
    setForm((f) => {
      const items = f.items.filter((_, i) => i !== index);
      return { ...f, items: items.length ? items : [''] };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const city = form.city === 'Друг' ? form.cityOther?.trim() || '' : form.city;
      const payload = {
        title: form.title,
        description: form.description,
        category: form.category,
        city,
        district: form.district,
        address: form.address,
        scheduledAt: form.scheduledAt || undefined,
        fromAddress: form.fromAddress,
        toAddress: form.toAddress,
        items: form.items,
        details: {
          passengers: form.passengers ? Number(form.passengers) : undefined,
          store: form.store || undefined,
          rooms: form.rooms || undefined,
          volunteersNeeded: form.volunteersNeeded ? Number(form.volunteersNeeded) : undefined,
          durationHours: form.durationHours ? Number(form.durationHours) : undefined,
        },
      };

      const d = await api.post('/events', payload);
      navigate(`/events/${d.event._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const showItems = form.category === 'shopping' || form.category === 'donation';
  const showTransport = form.category === 'transport';
  const showAddress = form.category !== 'transport';

  return (
    <div className="container page">
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <h1 className="title">Нова заявка за помощ</h1>
        <p className="subtitle">
          Попълни град и адрес ръчно. GPS се ползва само при търсене на заявки наблизо.
        </p>

        {error && <div className="alert error">{error}</div>}

        <form onSubmit={handleSubmit} className="card">
          <div className="field">
            <label>Категория</label>
            <div className="grid cols-3">
              {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                <button
                  type="button"
                  key={key}
                  className={`btn ${form.category === key ? '' : 'ghost'}`}
                  onClick={() => setCategory(key)}
                  style={{ flexDirection: 'column', padding: '14px 8px', height: '100%' }}
                >
                  <span style={{ fontSize: 22 }}>{info.icon}</span>
                  <span style={{ fontSize: 13 }}>{info.label}</span>
                </button>
              ))}
            </div>
          </div>

          {selected?.sensitive && (
            <div className="alert info">
              🔒 Само <b>верифицирани доброволци</b> ще могат да кандидатстват.
            </div>
          )}

          <div className="field">
            <label>Заглавие</label>
            <input className="input" value={form.title} onChange={update('title')} required placeholder="напр. Нужна е помощ за покупки от аптека" />
          </div>
          <div className="field">
            <label>Описание</label>
            <textarea className="textarea" value={form.description} onChange={update('description')} placeholder="Опиши детайлите…" />
          </div>

          <h3 style={{ margin: '4px 0 12px' }}>Локация на заявката</h3>

          <div className="grid cols-2">
            <div className="field">
              <label>Град *</label>
              <select className="select" value={form.city} onChange={update('city')} required>
                <option value="">Избери град</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Район / квартал</label>
              <input className="input" value={form.district} onChange={update('district')} placeholder="напр. Лозенец, Център…" />
            </div>
          </div>

          {form.city === 'Друг' && (
            <div className="field">
              <label>Име на града</label>
              <input className="input" value={form.cityOther || ''} onChange={update('cityOther')} required placeholder="Въведи град" />
            </div>
          )}

          {showTransport && (
            <div className="dynamic-block">
              <h3>Маршрут</h3>
              <div className="field">
                <label>Начална точка *</label>
                <input className="input" value={form.fromAddress} onChange={update('fromAddress')} required placeholder="Откъде да тръгне" />
              </div>
              <div className="field">
                <label>Крайна точка *</label>
                <input className="input" value={form.toAddress} onChange={update('toAddress')} required placeholder="Къде да пристигне" />
              </div>
              <div className="field">
                <label>Брой пътници</label>
                <input className="input" type="number" min="1" max="8" value={form.passengers} onChange={update('passengers')} placeholder="1" />
              </div>
            </div>
          )}

          {showAddress && (
            <div className="field">
              <label>{form.category === 'shopping' ? 'Адрес за доставка' : 'Адрес'}</label>
              <input className="input" value={form.address} onChange={update('address')} placeholder="ул. …" />
            </div>
          )}

          {form.category === 'shopping' && (
            <div className="field">
              <label>Магазин / аптека (по избор)</label>
              <input className="input" value={form.store} onChange={update('store')} placeholder="напр. аптека в квартала" />
            </div>
          )}

          {form.category === 'cleaning' && (
            <div className="field">
              <label>Какво да се почисти</label>
              <input className="input" value={form.rooms} onChange={update('rooms')} placeholder="напр. кухня, баня, всекидневна" />
            </div>
          )}

          {form.category === 'home_event' && (
            <div className="grid cols-2">
              <div className="field">
                <label>Нужни доброволци</label>
                <input className="input" type="number" min="1" value={form.volunteersNeeded} onChange={update('volunteersNeeded')} />
              </div>
              <div className="field">
                <label>Продължителност (часове)</label>
                <input className="input" type="number" min="1" step="0.5" value={form.durationHours} onChange={update('durationHours')} />
              </div>
            </div>
          )}

          {showItems && (
            <div className="dynamic-block">
              <div className="dynamic-block__head">
                <div>
                  <h3 className="dynamic-block__title">
                    {form.category === 'shopping' ? 'Списък за покупки' : 'Какво се дарява'}
                  </h3>
                  <p className="dynamic-block__hint">
                    {form.category === 'shopping'
                      ? 'Добави какво да се купи — по един ред.'
                      : 'Добави какво даряваш — по един ред.'}
                  </p>
                </div>
                <button type="button" className="btn-add-item" onClick={addItem}>
                  <span aria-hidden="true">+</span> Добави
                </button>
              </div>
              <ul className="item-list">
                {form.items.map((item, i) => (
                  <li key={i} className="item-row">
                    <span className="item-row__num" aria-hidden="true">{i + 1}</span>
                    <input
                      className="input item-row__input"
                      value={item}
                      onChange={(e) => updateItem(i, e.target.value)}
                      placeholder={form.category === 'shopping' ? `напр. хляб, мляко…` : `напр. дрехи, храна…`}
                      aria-label={form.category === 'shopping' ? `Артикул ${i + 1}` : `Дарение ${i + 1}`}
                    />
                    <button
                      type="button"
                      className="btn-remove-item"
                      onClick={() => removeItem(i)}
                      disabled={form.items.length <= 1}
                      aria-label="Премахни"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="field">
            <label>Кога (по избор)</label>
            <input className="input" type="datetime-local" value={form.scheduledAt} onChange={update('scheduledAt')} />
          </div>

          <button className="btn accent block" disabled={loading}>
            {loading ? 'Създаване…' : 'Публикувай заявката'}
          </button>
        </form>
      </div>
    </div>
  );
}
