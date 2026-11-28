import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Камера / качване + ръчно изрязване (плъзгане нагоре/надолу, зуум).
 */
export default function CameraCapture({ onCapture, captured, facingMode = 'user', label }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);

  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null); // сурова снимка преди изрязване
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });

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
    } catch {
      setError('Няма достъп до камера. Можеш да качиш снимка от файл.');
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  }

  useEffect(() => () => stopCamera(), []);

  function beginEdit(dataUrl) {
    setDraft(dataUrl);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setImgSize({ w: 0, h: 0 });
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    beginEdit(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  }

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => beginEdit(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function onImgLoad(e) {
    setImgSize({ w: e.target.naturalWidth, h: e.target.naturalHeight });
  }

  const clampOffset = useCallback(
    (x, y, z, natural = imgSize) => {
      const stage = stageRef.current;
      if (!stage || !natural.w) return { x, y };
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      // cover scale at zoom 1
      const cover = Math.max(sw / natural.w, sh / natural.h);
      const dispW = natural.w * cover * z;
      const dispH = natural.h * cover * z;
      const maxX = Math.max(0, (dispW - sw) / 2);
      const maxY = Math.max(0, (dispH - sh) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [imgSize]
  );

  function onPointerDown(e) {
    if (!draft) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  }

  function onPointerMove(e) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom)
    );
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  function changeZoom(next) {
    const z = Math.min(3, Math.max(1, next));
    setZoom(z);
    setOffset((o) => clampOffset(o.x, o.y, z));
  }

  function confirmCrop() {
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img || !draft) return;

    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const cover = Math.max(sw / nw, sh / nh);
    const scale = cover * zoom;

    // Центърът на stage в координати на изображението
    const centerX = nw / 2 - offset.x / scale;
    const centerY = nh / 2 - offset.y / scale;
    const cropW = sw / scale;
    const cropH = sh / scale;
    const sx = Math.max(0, Math.min(nw - cropW, centerX - cropW / 2));
    const sy = Math.max(0, Math.min(nh - cropH, centerY - cropH / 2));

    const out = document.createElement('canvas');
    out.width = Math.round(Math.min(1200, cropW));
    out.height = Math.round(out.width * (sh / sw));
    const ctx = out.getContext('2d');
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, out.width, out.height);
    onCapture(out.toDataURL('image/jpeg', 0.88));
    setDraft(null);
  }

  function resetAll() {
    setDraft(null);
    onCapture(null);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
  }

  const editing = Boolean(draft) && !captured;

  return (
    <div>
      {label && <label style={{ fontWeight: 600, display: 'block', marginBottom: 8 }}>{label}</label>}

      <div
        className={`cam-box ${editing ? 'cam-box--edit' : ''}`}
        ref={stageRef}
        onPointerDown={editing ? onPointerDown : undefined}
        onPointerMove={editing ? onPointerMove : undefined}
        onPointerUp={editing ? onPointerUp : undefined}
        onPointerCancel={editing ? onPointerUp : undefined}
      >
        {captured ? (
          <img src={captured} alt="снимка" />
        ) : editing ? (
          <>
            <img
              ref={imgRef}
              src={draft}
              alt="за изрязване"
              className="cam-edit-img"
              draggable={false}
              onLoad={onImgLoad}
              style={{
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              }}
            />
            <div className="cam-crop-frame" aria-hidden="true" />
          </>
        ) : active ? (
          <video ref={videoRef} playsInline muted />
        ) : (
          <span className="muted" style={{ color: '#94a3b8' }}>Няма снимка</span>
        )}
      </div>

      {editing && (
        <div className="cam-edit-tools">
          <p className="cam-edit-hint">Плъзни снимката нагоре/надолу · зуум за изрязване</p>
          <label className="cam-zoom">
            <span>Зуум</span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
            />
          </label>
        </div>
      )}

      {error && <p className="muted" style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}

      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        {captured ? (
          <button type="button" className="btn ghost sm" onClick={resetAll}>
            Направи нова
          </button>
        ) : editing ? (
          <>
            <button type="button" className="btn ghost sm" onClick={() => setDraft(null)}>
              Отказ
            </button>
            <button type="button" className="btn sm" onClick={confirmCrop}>
              Изрежи и запази
            </button>
          </>
        ) : active ? (
          <>
            <button type="button" className="btn sm" onClick={takePhoto}>Снимай</button>
            <button type="button" className="btn ghost sm" onClick={stopCamera}>Спри</button>
          </>
        ) : (
          <button type="button" className="btn ghost sm" onClick={startCamera}>Включи камера</button>
        )}
        {!captured && !editing && (
          <label className="btn ghost sm" style={{ cursor: 'pointer' }}>
            Качи файл
            <input type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
          </label>
        )}
      </div>
    </div>
  );
}
