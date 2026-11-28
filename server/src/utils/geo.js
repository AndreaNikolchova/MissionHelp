/** Haversine distance in km between two lat/lng points */
export function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Приблизителни центрове на градове (fallback ако заявката няма GPS) */
export const CITY_COORDS = {
  софия: { lat: 42.6977, lng: 23.3219 },
  пловдив: { lat: 42.1354, lng: 24.7453 },
  варна: { lat: 43.2141, lng: 27.9147 },
  бургас: { lat: 42.5048, lng: 27.4626 },
  русе: { lat: 43.8356, lng: 25.9657 },
  'стара загора': { lat: 42.4258, lng: 25.6345 },
  плевен: { lat: 43.417, lng: 24.6067 },
  добрич: { lat: 43.5726, lng: 27.8273 },
  сливен: { lat: 42.6824, lng: 26.322 },
  шумен: { lat: 43.2712, lng: 26.9361 },
  перник: { lat: 42.6052, lng: 23.0378 },
  хасково: { lat: 41.9344, lng: 25.555 },
  ямбол: { lat: 42.4842, lng: 26.5035 },
  пазарджик: { lat: 42.1928, lng: 24.3336 },
  благоевград: { lat: 42.0209, lng: 23.0943 },
  'велико търново': { lat: 43.0757, lng: 25.6172 },
  враца: { lat: 43.2102, lng: 23.5529 },
  габрово: { lat: 42.8742, lng: 25.3187 },
  асеновград: { lat: 42.0106, lng: 24.877 },
  видин: { lat: 43.9962, lng: 22.8679 },
  sofia: { lat: 42.6977, lng: 23.3219 },
  plovdiv: { lat: 42.1354, lng: 24.7453 },
  varna: { lat: 43.2141, lng: 27.9147 },
  burgas: { lat: 42.5048, lng: 27.4626 },
};

export function cityCenter(city) {
  const key = (city || '').trim().toLowerCase();
  return key && CITY_COORDS[key] ? { ...CITY_COORDS[key] } : null;
}

/**
 * За радиус при търсене: винаги по града на заявката.
 * GPS на потребителя се ползва само като „къде съм аз“, не като адрес на заявката.
 */
export function resolveEventCoords(event) {
  const center = cityCenter(event.city);
  if (center) return { ...center, source: 'city' };

  if (event.location?.lat != null && event.location?.lng != null) {
    return {
      lat: Number(event.location.lat),
      lng: Number(event.location.lng),
      source: 'stored',
    };
  }
  return null;
}

