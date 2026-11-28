import { Router } from 'express';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * PATCH /api/users/me — редактиране на собствения профил.
 * Позволява смяна на име, телефон, град, кратко описание и (по желание) парола.
 * Работи за всеки влязъл потребител, включително админ.
 */
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const { name, phone, city, bio, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'Потребителят не е намерен' });

    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    if (typeof phone === 'string') user.phone = phone.trim();
    if (typeof city === 'string') user.city = city.trim();
    if (typeof bio === 'string') user.bio = bio.trim();

    // Смяна на парола (само ако е подадена нова)
    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Новата парола трябва да е поне 6 символа' });
      }
      const ok = await user.checkPassword(currentPassword || '');
      if (!ok) return res.status(400).json({ error: 'Текущата парола е грешна' });
      await user.setPassword(newPassword);
    }

    await user.save();
    res.json({ user: user.toPublic() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при запазване на профила' });
  }
});

export default router;
