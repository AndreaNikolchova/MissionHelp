/**
 * Валидация на българско ЕГН (единен граждански номер).
 * Проверява дължина, валидна дата и контролна цифра.
 */
const WEIGHTS = [2, 4, 8, 5, 10, 9, 7, 3, 6];

export function validateEGN(egnRaw) {
  if (!egnRaw) return false;
  const egn = String(egnRaw).replace(/\D/g, '');
  if (egn.length !== 10) return false;

  let year = parseInt(egn.slice(0, 2), 10);
  let month = parseInt(egn.slice(2, 4), 10);
  const day = parseInt(egn.slice(4, 6), 10);

  // Месецът кодира и века:
  if (month >= 1 && month <= 12) year += 1900;
  else if (month >= 21 && month <= 32) {
    year += 1800;
    month -= 20;
  } else if (month >= 41 && month <= 52) {
    year += 2000;
    month -= 40;
  } else return false;

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return false;
  }

  // Контролна цифра
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(egn[i], 10) * WEIGHTS[i];
  const check = (sum % 11) % 10;
  return check === parseInt(egn[9], 10);
}
