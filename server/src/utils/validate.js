/** Нормализира български телефон до формат 08XXXXXXXX */
export function normalizeBgPhone(raw) {
  let s = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('00359')) s = `0${s.slice(5)}`;
  else if (s.startsWith('+359')) s = `0${s.slice(4)}`;
  else if (s.startsWith('359') && s.length >= 12) s = `0${s.slice(3)}`;
  return s;
}

/** Валиден BG мобилен: 087/088/089/098 + 7 цифри (общо 10) */
export function isValidBgPhone(raw) {
  const phone = normalizeBgPhone(raw);
  return /^0(87|88|89|98)\d{7}$/.test(phone);
}

export function isValidPersonName(value) {
  const s = String(value || '').trim();
  if (s.length < 2 || s.length > 50) return false;
  // Букви (вкл. кирилица), интервал, тире, апостроф
  return /^[\p{L}][\p{L}\s'\-]*$/u.test(s);
}
