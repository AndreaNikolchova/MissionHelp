import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import CameraCapture from './CameraCapture.jsx';
import { loadFaceModels, compareFaces } from '../lib/faceVerify.js';
import { readIdCard } from '../lib/ocr.js';

/** AI верификация — само в профила */
export default function VerifyFlow({ onDone }) {
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [idCard, setIdCard] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function runVerification() {
    setStep(2);
    setError('');
    try {
      await loadFaceModels(setProgress);
      setProgress('Сравняване на лицето от картата със селфито…');
      const face = await compareFaces(idCard, selfie);
      if (face.error) {
        setError(face.error);
        setStep(1);
        return;
      }
      const ocr = await readIdCard(idCard, setProgress);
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
    <div className="verify-flow">
      <h2 className="title" style={{ fontSize: '1.45rem', marginBottom: 6 }}>AI Верификация</h2>
      <p className="subtitle" style={{ marginTop: 0 }}>
        Лична карта + селфи. Проверката е автоматична (лице + ЕГН); при нужда админ преглежда ръчно.
      </p>

      <div className="step-dots">
        <div className={`dot ${step > 0 ? 'done' : step === 0 ? 'active' : ''}`} />
        <div className={`dot ${step > 1 ? 'done' : step === 1 ? 'active' : ''}`} />
        <div className={`dot ${step >= 3 ? 'done' : step === 2 ? 'active' : ''}`} />
      </div>

      {error && <div className="alert error">{error}</div>}

      {step === 0 && (
        <div className="card">
          <h3>Стъпка 1 — Лицевата страна на личната карта</h3>
          <p className="muted">Увери се, че снимката и текстът се виждат ясно.</p>
          <CameraCapture captured={idCard} onCapture={setIdCard} facingMode="environment" />
          <div className="row" style={{ marginTop: 16, flexWrap: 'wrap' }}>
            {onDone && (
              <button type="button" className="btn ghost" onClick={onDone}>Отказ</button>
            )}
            <button type="button" className="btn" style={{ flex: 1 }} disabled={!idCard} onClick={() => setStep(1)}>
              Продължи
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card">
          <h3>Стъпка 2 — Селфи на лицето ти</h3>
          <p className="muted">Гледай право в камерата, на добра светлина.</p>
          <CameraCapture captured={selfie} onCapture={setSelfie} facingMode="user" />
          <div className="row" style={{ marginTop: 16 }}>
            <button type="button" className="btn ghost" onClick={() => setStep(0)}>Назад</button>
            <button type="button" className="btn" style={{ flex: 1 }} disabled={!selfie} onClick={runVerification}>
              Провери
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="verify-status verify-status--busy">
          <div className="verify-status__orb" aria-hidden="true">
            <span className="verify-status__spin" />
          </div>
          <h3>Проверяваме…</h3>
          <p className="muted">{progress || 'Моля изчакай'}</p>
        </div>
      )}

      {step === 3 && result && (
        <div className={`verify-status ${result.autoApproved ? 'verify-status--ok' : 'verify-status--wait'}`}>
          <div className="verify-status__orb" aria-hidden="true">
            {result.autoApproved ? (
              <svg viewBox="0 0 48 48" width="40" height="40" fill="none">
                <path d="M12 25.5 20.5 34 36 15" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 48 48" width="40" height="40" fill="none">
                <circle cx="24" cy="24" r="10" stroke="currentColor" strokeWidth="3" opacity="0.35" />
                <path d="M24 14a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <circle cx="24" cy="24" r="3.5" fill="currentColor" />
              </svg>
            )}
          </div>
          <p className="verify-status__eyebrow">
            {result.autoApproved ? 'Готово' : 'Почти готово'}
          </p>
          <h3>{result.autoApproved ? 'Одобрен' : 'Изчаква администратор'}</h3>
          <p className="verify-status__text">
            {result.autoApproved
              ? 'Профилът ти е верифициран. Можеш да кандидатстваш и за чувствителни задачи.'
              : 'Снимките са приети. Администратор ще прегледа заявката и ще я одобри или отхвърли.'}
          </p>
          {onDone && (
            <button
              type="button"
              className={`btn block ${result.autoApproved ? 'accent' : ''}`}
              onClick={onDone}
            >
              Към профила
            </button>
          )}
        </div>
      )}
    </div>
  );
}
