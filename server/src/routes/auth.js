import { Router } from 'express';
import { User } from '../models/User.js';
import { signToken } from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';
import { isValidBgPhone, isValidPersonName, normalizeBgPhone } from '../utils/validate.js';
import { sendWelcomeEmail } from '../utils/mail.js';

const router = Router();

const ALLOWED_CITIES = [
  'София',
  'Пловдив',
  'Варна',
  'Бургас',
  'Русе',
  'Стара Загора',
  'Плевен',
  'Добрич',
  'Сливен',
  'Шумен',
  'Перник',
  'Хасково',
  'Ямбол',
  'Пазарджик',
  'Благоевград',
  'Велико Търново',
  'Враца',
  'Габрово',
  'Асеновград',
  'Видин',
];

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, name, email, password, phone, city, cityOther, role } = req.body;

    const fn = String(firstName || '').trim();
    const ln = String(lastName || '').trim();
    const fullName = fn && ln ? `${fn} ${ln}` : String(name || '').trim();

    if (!fn || !ln) {
      return res.status(400).json({ error: 'Име и фамилия са задължителни' });
    }
    if (!isValidPersonName(fn) || !isValidPersonName(ln)) {
      return res.status(400).json({ error: 'Името и фамилията трябва да са валидни (само букви)' });
    }
    if (!email || !password) {
      return res.status(400).json({ error: 'Имейл и парола са задължителни' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Паролата трябва да е поне 6 символа' });
    }
    if (!phone || !isValidBgPhone(phone)) {
      return res.status(400).json({
        error: 'Въведи валиден български мобилен номер (напр. 0888123456 или +359888123456)',
      });
    }

    let cityName = String(city || '').trim();
    if (cityName === 'Друг') {
      cityName = String(cityOther || '').trim();
      if (!cityName || cityName.length < 2) {
        return res.status(400).json({ error: 'Въведи име на града' });
      }
    } else if (!ALLOWED_CITIES.includes(cityName)) {
      return res.status(400).json({ error: 'Избери град от списъка' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Вече има регистрация с този имейл' });
    }

    // Не позволяваме регистрация директно като admin през публичния ендпойнт
    const safeRole = role === 'elderly' ? 'elderly' : 'volunteer';

    const user = new User({
      name: fullName,
      firstName: fn,
      lastName: ln,
      email,
      phone: normalizeBgPhone(phone),
      city: cityName,
      role: safeRole,
    });
    await user.setPassword(password);
    await user.save();

    // Благодарствен имейл — не блокира регистрацията при SMTP грешка
    sendWelcomeEmail(user).catch(() => {});

    const token = signToken(user);
    res.status(201).json({ token, user: user.toPublic() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при регистрация' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Имейл и парола са задължителни' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.checkPassword(password))) {
      return res.status(401).json({ error: 'Грешен имейл или парола' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toPublic() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при вход' });
  }
});

// GET /api/auth/me — текущият потребител
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

export default router;
