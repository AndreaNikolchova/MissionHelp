import Tesseract from 'tesseract.js';

/**
 * Разчита текста от снимка на лична карта (OCR).
 * Опитва да извлече имена, ЕГН и номер на документа.
 * Ползва 'eng' (българските лични карти имат латинска транслитерация + цифри).
 */
export async function readIdCard(dataUrl, onProgress) {
  const { data } = await Tesseract.recognize(dataUrl, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        onProgress?.(`Разчитане на картата… ${Math.round(m.progress * 100)}%`);
      }
    },
  });

  const text = data.text || '';
  return {
    rawText: text,
    egn: extractEGN(text),
    documentNumber: extractDocNumber(text),
    fullName: extractName(text),
  };
}

// ЕГН: 10 последователни цифри
function extractEGN(text) {
  const matches = text.replace(/\s/g, '').match(/\d{10}/g);
  return matches ? matches[0] : null;
}

// Номер на документа: обикновено 9 цифри (може да започва с буква)
function extractDocNumber(text) {
  const m = text.match(/\b[A-Z]{0,2}\d{9}\b/);
  return m ? m[0] : null;
}

// Груб опит за име: ред само с главни латински букви (имена на БГ лична карта)
function extractName(text) {
  const lines = text.split('\n').map((l) => l.trim());
  const candidate = lines.find((l) => /^[A-Z][A-Z\s]{4,}$/.test(l) && l.split(/\s+/).length >= 2);
  return candidate || null;
}
