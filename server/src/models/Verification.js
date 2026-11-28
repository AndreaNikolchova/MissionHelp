import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Заявка за верификация на доброволец чрез лична карта + селфи.
 *
 * AI частта (OCR на картата + сравнение на лица) се прави КЛИЕНТСКИ в браузъра
 * (face-api.js + Tesseract.js) и резултатите се изпращат тук заедно със снимките.
 * Сървърът пази снимките, авто-одобрява при висок score, иначе чака админ преглед.
 */
const verificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // Пътища до запазените снимки (в /uploads)
    idCardImageUrl: { type: String, required: true },
    selfieImageUrl: { type: String, required: true },

    // Данни извлечени с OCR от личната карта
    ocr: {
      fullName: String,
      egn: String, // ЕГН
      documentNumber: String,
      rawText: String,
    },

    // Резултат от сравнението на лицата (face-api.js)
    faceMatch: {
      distance: Number, // евклидово разстояние между embedding-ите (по-малко = по-близо)
      score: Number, // 0-1, по-високо = по-сигурно съвпадение
      matched: Boolean, // дали е под прага
    },

    // Валидна ли е контролната сума на ЕГН
    egnValid: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    // Как е решено: автоматично от AI или ръчно от админ
    decisionMethod: { type: String, enum: ['auto', 'manual', null], default: null },

    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewNote: { type: String },
  },
  { timestamps: true }
);

export const Verification = mongoose.model('Verification', verificationSchema);
