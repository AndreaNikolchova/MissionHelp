/** Приблизителни центрове — когато градът е сменен ръчно, не пазим чужд GPS */
export const CITY_COORDS = {
  София: { lat: 42.6977, lng: 23.3219 },
  Пловдив: { lat: 42.1354, lng: 24.7453 },
  Варна: { lat: 43.2141, lng: 27.9147 },
  Бургас: { lat: 42.5048, lng: 27.4626 },
  Русе: { lat: 43.8356, lng: 25.9657 },
  'Стара Загора': { lat: 42.4258, lng: 25.6345 },
  Плевен: { lat: 43.417, lng: 24.6067 },
  Добрич: { lat: 43.5726, lng: 27.8273 },
  Сливен: { lat: 42.6824, lng: 26.322 },
  Шумен: { lat: 43.2712, lng: 26.9361 },
  Перник: { lat: 42.6052, lng: 23.0378 },
  Хасково: { lat: 41.9344, lng: 25.555 },
  Ямбол: { lat: 42.4842, lng: 26.5035 },
  Пазарджик: { lat: 42.1928, lng: 24.3336 },
  Благоевград: { lat: 42.0209, lng: 23.0943 },
  'Велико Търново': { lat: 43.0757, lng: 25.6172 },
  Враца: { lat: 43.2102, lng: 23.5529 },
  Габрово: { lat: 42.8742, lng: 25.3187 },
  Асеновград: { lat: 42.0106, lng: 24.877 },
  Видин: { lat: 43.9962, lng: 22.8679 },
  Sofia: { lat: 42.6977, lng: 23.3219 },
  Burgas: { lat: 42.5048, lng: 27.4626 },
};

export function coordsForCity(city) {
  if (!city || city === 'Друг') return null;
  return CITY_COORDS[city] || CITY_COORDS[city.trim()] || null;
}

/**
 * Взима текущата GPS локация и опитва reverse geocode през Nominatim (без API ключ).
 */
export function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Браузърът не поддържа геолокация'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.message || 'Неуспешно вземане на локация')),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  });
}

export async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=bg`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Неуспешно разчитане на адреса');
  const data = await res.json();
  const a = data.address || {};
  const city =
    a.city ||
    a.town ||
    a.municipality ||
    a.village ||
    a.county ||
    '';
  const district = a.suburb || a.neighbourhood || a.quarter || a.city_district || '';
  const road = [a.road, a.house_number].filter(Boolean).join(' ');
  return {
    city,
    district,
    address: road || data.display_name?.split(',')[0] || '',
    raw: data,
  };
}
