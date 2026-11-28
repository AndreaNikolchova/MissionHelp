import { Router } from 'express';
import { User } from '../models/User.js';
import { Event, CATEGORIES, SENSITIVE_CATEGORIES } from '../models/Event.js';
import { Verification } from '../models/Verification.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendVerifiedEmail } from '../utils/mail.js';

const router = Router();

// Всички маршрути тук изискват админ
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats — обобщена статистика за таблото
router.get('/stats', async (req, res) => {
  const [users, volunteers, verified, events, openEvents, pendingVerifs] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'volunteer' }),
    User.countDocuments({ verificationLevel: 'verified' }),
    Event.countDocuments(),
    Event.countDocuments({ status: 'open' }),
    Verification.countDocuments({ status: 'pending' }),
  ]);
  res.json({
    stats: { users, volunteers, verified, events, openEvents, pendingVerifs },
  });
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users: users.map((u) => u.toPublic()) });
});

// GET /api/admin/users/:id — пълен профил на потребител + неговите заявки
router.get('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'Потребителят не е намерен' });
  const [created, assigned] = await Promise.all([
    Event.find({ createdBy: user._id }).sort({ createdAt: -1 }),
    Event.find({ assignedVolunteer: user._id }).sort({ createdAt: -1 }),
  ]);
  res.json({ user: user.toPublic(), created, assigned });
});

// PATCH /api/admin/users/:id — промяна на роля (не можеш да променяш себе си)
router.patch('/users/:id', async (req, res) => {
  const { role } = req.body;
  if (req.params.id === req.user._id.toString()) {
    return res.status(403).json({ error: 'Не можеш да променяш собствения си профил' });
  }
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'Потребителят не е намерен' });
  if (role && ['volunteer', 'elderly', 'admin'].includes(role)) user.role = role;
  await user.save();
  res.json({ user: user.toPublic() });
});

// DELETE /api/admin/users/:id (не можеш да изтриеш себе си)
router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(403).json({ error: 'Не можеш да изтриеш собствения си профил' });
  }
  await User.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// GET /api/admin/verifications?status=pending
router.get('/verifications', async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const verifications = await Verification.find(filter)
    .sort({ createdAt: -1 })
    .populate('user', 'name email phone city verificationLevel verificationStatus');
  res.json({ verifications });
});

// POST /api/admin/verifications/:id/review — ръчно одобрение/отхвърляне
router.post('/verifications/:id/review', async (req, res) => {
  const { decision, note } = req.body; // decision: 'approve' | 'reject'
  const v = await Verification.findById(req.params.id);
  if (!v) return res.status(404).json({ error: 'Заявката не е намерена' });

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ error: 'decision трябва да е approve или reject' });
  }

  v.status = decision === 'approve' ? 'approved' : 'rejected';
  v.decisionMethod = 'manual';
  v.reviewedBy = req.user._id;
  v.reviewNote = note;
  await v.save();

  const user = await User.findById(v.user);
  if (user) {
    user.verificationStatus = v.status;
    user.verificationLevel = v.status === 'approved' ? 'verified' : 'basic';
    await user.save();
    if (decision === 'approve') {
      sendVerifiedEmail(user).catch(() => {});
    }
  }

  res.json({ verification: v, user: user?.toPublic() });
});

// GET /api/admin/events
router.get('/events', async (req, res) => {
  const events = await Event.find()
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name email')
    .populate('assignedVolunteer', 'name');
  res.json({ events });
});

// PATCH /api/admin/events/:id — редакция на събитие от админ
router.patch('/events/:id', async (req, res) => {
  const { title, description, category, city, address, scheduledAt, status, requiresVerified } = req.body;
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ error: 'Събитието не е намерено' });

  if (category !== undefined) {
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Невалидна категория' });
    event.category = category;
    // Авто-настройка дали изисква верификация според категорията
    event.requiresVerified = SENSITIVE_CATEGORIES.includes(category);
  }
  if (title !== undefined) event.title = title;
  if (description !== undefined) event.description = description;
  if (city !== undefined) event.city = city;
  if (address !== undefined) event.address = address;
  if (scheduledAt !== undefined) event.scheduledAt = scheduledAt || null;
  if (status !== undefined) event.status = status;
  if (requiresVerified !== undefined) event.requiresVerified = requiresVerified;

  await event.save();
  res.json({ event });
});

// DELETE /api/admin/events/:id — модерация
router.delete('/events/:id', async (req, res) => {
  await Event.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
