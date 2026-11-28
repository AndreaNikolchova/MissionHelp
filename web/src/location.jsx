import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getCurrentPosition } from './lib/geo.js';

const LocationContext = createContext(null);
const CACHE_KEY = 'misiya_user_location';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 мин
const DEFAULT_RADIUS_KM = 20;

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.lat || !data?.lng || !data?.at) return null;
    if (Date.now() - data.at > CACHE_TTL_MS) return null;
    return { lat: data.lat, lng: data.lng };
  } catch {
    return null;
  }
}

function writeCache(coords) {
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ lat: coords.lat, lng: coords.lng, at: Date.now() })
  );
}

export function LocationProvider({ children }) {
  const [coords, setCoords] = useState(() => readCache());
  const [status, setStatus] = useState(() => (readCache() ? 'ready' : 'idle')); // idle|loading|ready|error|denied
  const [error, setError] = useState('');
  const [nearbyOnly, setNearbyOnly] = useState(true);
  const [radiusKm] = useState(DEFAULT_RADIUS_KM);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const pos = await getCurrentPosition();
      setCoords(pos);
      writeCache(pos);
      setStatus('ready');
      return pos;
    } catch (e) {
      const msg = e.message || 'Неуспешна локация';
      setError(msg);
      setStatus(msg.toLowerCase().includes('denied') ? 'denied' : 'error');
      return null;
    }
  }, []);

  // Автоматично взимане при вход в приложението
  useEffect(() => {
    if (coords) {
      setStatus('ready');
      return;
    }
    refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <LocationContext.Provider
      value={{
        coords,
        status,
        error,
        nearbyOnly,
        setNearbyOnly,
        radiusKm,
        refresh,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationCtx() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationCtx трябва да е в <LocationProvider>');
  return ctx;
}
