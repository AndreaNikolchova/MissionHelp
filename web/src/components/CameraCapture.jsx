import { useEffect, useRef, useState } from 'react';

/**
 * Прави снимка през уеб камерата ИЛИ позволява качване на файл.
 * При снимка/избор извиква onCapture(dataUrl).
 */
export default function CameraCapture({ onCapture, captured, facingMode = 'user', label }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');

  async function startCamera() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
    } catch (e) {
      setError('Няма достъп до камера. Можеш да качиш снимка от файл.');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  }

  useEffect(() => () => stopCamera(), []);

  function takePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    onCapture(dataUrl);
    stopCamera();
  }

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onCapture(reader.result);
    reader.readAsDataURL(file);
  }

  return (
    <div>
      {label && <label style={{ fontWeight: 600, display: 'block', marginBottom: 8 }}>{label}</label>}
      <div className="cam-box">
        {captured ? (
          <img src={captured} alt="снимка" />
        ) : active ? (
          <video ref={videoRef} playsInline muted />
        ) : (
          <span className="muted" style={{ color: '#94a3b8' }}>Няма снимка</span>
        )}
      </div>

      {error && <p className="muted" style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}

      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        {captured ? (
          <button type="button" className="btn ghost sm" onClick={() => onCapture(null)}>
            Направи нова
          </button>
        ) : active ? (
          <>
            <button type="button" className="btn sm" onClick={takePhoto}>📸 Снимай</button>
            <button type="button" className="btn ghost sm" onClick={stopCamera}>Спри</button>
          </>
        ) : (
          <button type="button" className="btn ghost sm" onClick={startCamera}>📷 Включи камера</button>
        )}
        {!captured && (
          <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
            📁 Качи файл
            <input type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
          </label>
        )}
      </div>
    </div>
  );
}
