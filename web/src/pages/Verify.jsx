import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import CameraCapture from '../components/CameraCapture.jsx';
import { loadFaceModels, compareFaces } from '../lib/faceVerify.js';
import { readIdCard } from '../lib/ocr.js';

export default function Verify() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0); // 0=карта, 1=селфи, 2=обработка, 3=резултат
  const [idCard, setIdCard] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (user.verificationLevel === 'verified') {
    return (
      <div className="container page">
        <div className="card center">
          <h1 className="title">Вече си верифициран ✅</h1>
          <p className="muted">Можеш да кандидатстваш и за чувствителни задачи.</p>
          <button className="btn" onClick={() => navigate('/dashboard')}>Към профила</button>
        </div>
      </div>
    );
  }

  async function runVerification() {
    setStep(2);
    setError('');
    try {
      // 1) AI модели за лице
      await loadFaceModels(setProgress);

      // 2) Сравнение на лицата
      setProgress('Сравняване на лицето от картата със селфито…');
      const face = await compareFaces(idCard, selfie);
      if (face.error) {
        setError(face.error);
        setStep(1);
        return;
      }

      // 3) OCR на личната карта
      const ocr = await readIdCard(idCard, setProgress);

      // 4) Изпращане към сървъра
      setProgress('Запис и проверка…');
      const d = await api.post('/verification', {
        idCardImage: idCard,
        selfieImage: selfie,
        ocr,
        faceMatch: face,
      });

      await refresh();
      setResult({ ...d, face, ocr });
      setStep(3);
    } catch (e) {
      setError(e.message || 'Грешка при верификация');
      setStep(1);
    }
  }

  return (
    <div className="container page">
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <h1 className="title">🤖 AI Верификация</h1>
        <p className="subtitle">
          За чувствителни задачи потвърждаваме самоличността ти с лична карта и селфи. Снимките се
          проверяват автоматично (лице + ЕГН) — ако нещо не е ясно, админ ще прегледа ръчно.
        </p>

        <div className="step-dots">
          <div className={`dot ${step > 0 ? 'done' : step === 0 ? 'active' : ''}`} />
          <div className={`dot ${step > 1 ? 'done' : step === 1 ? 'active' : ''}`} />
          <div className={`dot ${step >= 3 ? 'done' : step === 2 ? 'active' : ''}`} />
        </div>

        {error && <div className="alert error">{error}</div>}

        {/* Стъпка 1: лична карта */}
        {step === 0 && (
          <div className="card">
            <h3>Стъпка 1 — Лицевата страна на личната карта</h3>
            <p className="muted">Увери се, че снимката и текстът се виждат ясно.</p>
            <CameraCapture captured={idCard} onCapture={setIdCard} facingMode="environment" />
            <button className="btn block" style={{ marginTop: 16 }} disabled={!idCard} onClick={() => setStep(1)}>
              Продължи
            </button>
          </div>
        )}

        {/* Стъпка 2: селфи */}
        {step === 1 && (
          <div className="card">
            <h3>Стъпка 2 — Селфи на лицето ти</h3>
            <p className="muted">Гледай право в камерата, на добра светлина.</p>
            <CameraCapture captured={selfie} onCapture={setSelfie} facingMode="user" />
            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn ghost" onClick={() => setStep(0)}>Назад</button>
              <button className="btn" style={{ flex: 1 }} disabled={!selfie} onClick={runVerification}>
                🤖 Провери
              </button>
            </div>
          </div>
        )}

        {/* Обработка */}
        {step === 2 && (
          <div className="card center" style={{ padding: 40 }}>
            <div className="spinner" style={{ borderTopColor: 'var(--blue)', borderColor: 'rgba(14,124,134,.2)', width: 36, height: 36, margin: '0 auto 16px' }} />
            <h3>Обработка…</h3>
            <p className="muted">{progress}</p>
          </div>
        )}

        {/* Резултат */}
        {step === 3 && result && (
          <div className="card">
            <h3>{result.autoApproved ? '✅ Верифициран!' : '⏳ Заявката е приета'}</h3>
            <div className={`alert ${result.autoApproved ? 'success' : 'info'}`}>{result.message}</div>

            <h4>Детайли от проверката</h4>
            <div className="stack">
              <div className="spread">
                <span className="muted">Съвпадение на лицата</span>
                <b>{Math.round((result.face.score || 0) * 100)}% {result.face.matched ? '✓' : '✗'}</b>
              </div>
              <div className="spread">
                <span className="muted">Разстояние (по-малко = по-близо)</span>
                <b>{result.face.distance?.toFixed(3)}</b>
              </div>
              <div className="spread">
                <span className="muted">ЕГН (OCR)</span>
                <b>{result.ocr.egn || '— не е разчетено'}</b>
              </div>
              <div className="spread">
                <span className="muted">Валидно ЕГН</span>
                <b>{result.verification?.egnValid ? 'Да ✓' : 'Не ✗'}</b>
              </div>
              <div className="spread">
                <span className="muted">Име (OCR)</span>
                <b>{result.ocr.fullName || '—'}</b>
              </div>
            </div>

            <button className="btn block" style={{ marginTop: 18 }} onClick={() => navigate('/dashboard')}>
              Към профила
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
