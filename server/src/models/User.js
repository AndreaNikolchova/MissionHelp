import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema } = mongoose;

/**
 * Потребител на платформата.
 *
 * role:
 *   - 'volunteer' — доброволец, който помага
 *   - 'elderly'   — възрастен човек (или негов близък), който създава заявки за помощ
 *   - 'admin'     — администратор
 *
 * verificationStatus / verificationLevel:
 *   - 'basic'  профил може само за ОБЩИ (нечувствителни) дейности
 *   - 'verified' профил (минал през лична карта + лице) може за ЧУВСТВИТЕЛНИ:
 *     превоз до адрес, доставка до адрес, почистване вкъщи при възрастния.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true }, // пълно име (име + фамилия)
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true },
    city: { type: String, trim: true },

    role: {
      type: String,
      enum: ['volunteer', 'elderly', 'admin'],
      default: 'volunteer',
    },

    verificationLevel: {
      type: String,
      enum: ['basic', 'verified'],
      default: 'basic',
    },
    verificationStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },

    avatarUrl: { type: String },
    bio: { type: String, trim: true },
    // Прост рейтинг от свършена работа (за бъдещо разширение)
    rating: { type: Number, default: 0 },
    completedTasks: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Хешира паролата преди запис (ако е сменена)
userSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 10);
};

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Какво връщаме към клиента (без парола)
userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    firstName: this.firstName || '',
    lastName: this.lastName || '',
    email: this.email,
    phone: this.phone,
    city: this.city,
    role: this.role,
    verificationLevel: this.verificationLevel,
    verificationStatus: this.verificationStatus,
    avatarUrl: this.avatarUrl,
    bio: this.bio,
    rating: this.rating,
    completedTasks: this.completedTasks,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
