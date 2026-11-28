import * as faceapi from '@vladmandic/face-api';

// Моделите на face-api се зареждат от CDN (не е нужно да ги сваляш локално).
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model';

let modelsLoaded = false;

export async function loadFaceModels(onProgress) {
  if (modelsLoaded) return;
  onProgress?.('Зареждане на AI модели за лице…');
  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsLoaded = true;
}

// Зарежда data URL в <img> елемент
function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * Намира лице в изображение и връща неговия 128-измерен descriptor.
 * Връща null ако няма открито лице.
 */
export async function getFaceDescriptor(dataUrl) {
  const img = await loadImage(dataUrl);
  const detection = await faceapi
    .detectSingleFace(img)
    .withFaceLandmarks()
    .withFaceDescriptor();
  return detection ? detection.descriptor : null;
}

/**
 * Сравнява лицето от личната карта със селфито.
 * Връща { distance, score, matched }.
 * distance: евклидово разстояние (по-малко = по-близо)
 * score: 0-1 увереност (производна на разстоянието)
 */
export async function compareFaces(idCardDataUrl, selfieDataUrl, threshold = 0.5) {
  const [idDesc, selfieDesc] = await Promise.all([
    getFaceDescriptor(idCardDataUrl),
    getFaceDescriptor(selfieDataUrl),
  ]);

  if (!idDesc) return { error: 'Не е открито лице на личната карта. Снимай по-ясно.' };
  if (!selfieDesc) return { error: 'Не е открито лице на селфито. Снимай по-ясно.' };

  const distance = faceapi.euclideanDistance(idDesc, selfieDesc);
  // Превръщаме разстоянието в приблизителна увереност 0-1
  const score = Math.max(0, Math.min(1, 1 - distance));
  return { distance, score, matched: distance <= threshold };
}
