import { Router } from 'express';
import { User } from '../models/User.js';
import { signToken } from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, city, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Име, имейл и парола са задължителни' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Паролата трябва да е поне 6 символа' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Вече има регистрация с този имейл' });
    }

    // Не позволяваме регистрация директно като admin през публичния ендпойнт
    const safeRole = role === 'elderly' ? 'elderly' : 'volunteer';

    const user = new User({ name, email, phone, city, role: safeRole });
    await user.setPassword(password);
    await user.save();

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
