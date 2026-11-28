import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Категории на събитие/заявка за помощ.
 * Чувствителните (изискват верифициран доброволец) са маркирани в SENSITIVE_CATEGORIES.
 */
export const CATEGORIES = [
  'transport', // Превоз — начална + крайна точка
  'shopping', // Покупки / доставка — списък артикули
  'cleaning', // Почистване вкъщи
  'donation', // Дарение — какво се дарява
  'home_event', // Събитие с доброволци в дом за възрастни
  'companionship', // Компания / разговор
];

export const SENSITIVE_CATEGORIES = ['transport', 'shopping', 'cleaning'];

const eventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },

    category: { type: String, enum: CATEGORIES, required: true },

    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // Локация за филтриране по район
    city: { type: String, trim: true, index: true },
    district: { type: String, trim: true }, // район / квартал
    address: { type: String, trim: true },

    // Координати (от браузър геолокация)
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },

    // Превоз
    fromAddress: { type: String, trim: true },
    toAddress: { type: String, trim: true },

    // Динамични списъци (покупки / дарения) — добавяне/махане на инпути
    items: [{ type: String, trim: true }],

    // Допълнителни детайли според категорията
    details: {
      passengers: { type: Number }, // превоз
      store: { type: String }, // покупки — магазин/аптека
      rooms: { type: String }, // почистване
      volunteersNeeded: { type: Number }, // home_event
      durationHours: { type: Number },
      contactNote: { type: String },
    },

    scheduledAt: { type: Date },

    requiresVerified: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ['open', 'assigned', 'in_progress', 'completed', 'cancelled'],
      default: 'open',
    },

    applicants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    assignedVolunteer: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

eventSchema.index({ title: 'text', description: 'text', city: 'text', district: 'text', address: 'text' });

export const Event = mongoose.model('Event', eventSchema);
