import { Router } from 'express';
import { Event, CATEGORIES, SENSITIVE_CATEGORIES } from '../models/Event.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { distanceKm, resolveEventCoords, cityCenter } from '../utils/geo.js';

const router = Router();

router.get('/categories', (req, res) => {
  res.json({ categories: CATEGORIES, sensitive: SENSITIVE_CATEGORIES });
});

function canSeeVerifiedRequests(user) {
  return user?.role === 'admin' || user?.verificationLevel === 'verified';
}

/**
 * GET /api/events
 * Подробна търсачка + радиус: lat, lng, radiusKm (по подразбиране 20 при подадени координати)
 * Неверифицирани / гости не виждат заявки с requiresVerified.
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      q,
      category,
      status,
      city,
      district,
      verifiedOnly,
      from,
      to,
      lat,
      lng,
      radiusKm,
      nearbyOnly,
    } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    else filter.status = { $ne: 'cancelled' };
    if (city) filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, 'i');
    if (district) filter.district = new RegExp(escapeRegex(district.trim()), 'i');

    // Търсещите помощ виждат само собствените си заявки (+ кандидати)
    const isHelpSeeker = req.user?.role === 'elderly';
    if (isHelpSeeker) {
      filter.createdBy = req.user._id;
    } else {
      const allowVerified = canSeeVerifiedRequests(req.user);
      if (!allowVerified) {
        filter.requiresVerified = { $ne: true };
      } else if (verifiedOnly === 'true' || verifiedOnly === '1') {
        filter.requiresVerified = true;
      }
    }

    if (from || to) {
      filter.scheduledAt = {};
      if (from) filter.scheduledAt.$gte = new Date(from);
      if (to) filter.scheduledAt.$lte = new Date(to);
    }

    if (q && q.trim()) {
      const term = escapeRegex(q.trim());
      filter.$or = [
        { title: new RegExp(term, 'i') },
        { description: new RegExp(term, 'i') },
        { city: new RegExp(term, 'i') },
        { district: new RegExp(term, 'i') },
        { address: new RegExp(term, 'i') },
        { fromAddress: new RegExp(term, 'i') },
        { toAddress: new RegExp(term, 'i') },
        { items: new RegExp(term, 'i') },
      ];
    }

    let query = Event.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name city role')
      .populate('assignedVolunteer', 'name verificationLevel');

    if (isHelpSeeker) {
      query = query.populate('applicants', 'name verificationLevel rating phone');
    }

    let events = await query;

    // Радиус — само за доброволци / гости (търсене „наблизо“)
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const useNearby = !isHelpSeeker && nearbyOnly !== 'false' && nearbyOnly !== '0';
    const radius = parseFloat(radiusKm || '20');

    if (useNearby && Number.isFinite(userLat) && Number.isFinite(userLng) && Number.isFinite(radius)) {
      events = events
        .map((ev) => {
          const coords = resolveEventCoords(ev);
          if (!coords) return null;
          const dist = distanceKm(userLat, userLng, coords.lat, coords.lng);
          if (dist > radius) return null;
          const obj = ev.toObject();
          obj.distanceKm = Math.round(dist * 10) / 10;
          return obj;
        })
        .filter(Boolean)
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }

    res.json({
      events,
      meta: {
        mode: isHelpSeeker ? 'own' : 'browse',
        nearby: useNearby && Number.isFinite(userLat) && Number.isFinite(userLng),
        radiusKm: radius,
        lat: Number.isFinite(userLat) ? userLat : null,
        lng: Number.isFinite(userLng) ? userLng : null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при търсене' });
  }
});

// Моите заявки — ПРЕДИ /:id
router.get('/mine/created', requireAuth, async (req, res) => {
  const events = await Event.find({ createdBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('applicants', 'name verificationLevel rating')
    .populate('assignedVolunteer', 'name phone');
  res.json({ events });
});

router.get('/mine/assigned', requireAuth, async (req, res) => {
  const events = await Event.find({ assignedVolunteer: req.user._id })
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name phone city');
  res.json({ events });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('createdBy', 'name city role phone')
    .populate('assignedVolunteer', 'name verificationLevel phone')
    .populate('applicants', 'name verificationLevel rating');
  if (!event) return res.status(404).json({ error: 'Събитието не е намерено' });

  const uid = req.user?._id?.toString();
  const isOwner = uid && event.createdBy?._id?.toString() === uid;
  const isAssigned = uid && event.assignedVolunteer?._id?.toString() === uid;

  // Търсещите помощ виждат само собствените си заявки
  if (req.user?.role === 'elderly' && !isOwner) {
    return res.status(403).json({ error: 'Можеш да виждаш само собствените си заявки.' });
  }

  if (event.requiresVerified && !canSeeVerifiedRequests(req.user)) {
    if (!isOwner && !isAssigned) {
      return res.status(403).json({
        error: 'Тази заявка изисква верифициран профил.',
        needsVerification: true,
      });
    }
  }

  res.json({ event });
});

router.post('/', requireAuth, async (req, res) => {
  try {
    if (req.user.role === 'volunteer') {
      return res.status(403).json({
        error: 'Доброволците не създават заявки — можеш само да кандидатстваш по чужди.',
      });
    }
    if (req.user.role !== 'elderly' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нямаш права да създаваш заявки.' });
    }

    const {
      title,
      description,
      category,
      address,
      city,
      district,
      scheduledAt,
      fromAddress,
      toAddress,
      items,
      details,
    } = req.body;

    if (!title || !category) {
      return res.status(400).json({ error: 'Заглавие и категория са задължителни' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Невалидна категория' });
    }
    if (!city || !String(city).trim()) {
      return res.status(400).json({ error: 'Градът е задължителен (за филтриране по район)' });
    }

    if (category === 'transport') {
      if (!fromAddress?.trim() || !toAddress?.trim()) {
        return res.status(400).json({ error: 'За превоз са нужни начална и крайна точка' });
      }
    }

    const requiresVerified = SENSITIVE_CATEGORIES.includes(category);
    const cleanItems = Array.isArray(items)
      ? items.map((i) => String(i).trim()).filter(Boolean)
      : [];

    // GPS на създателя НЕ се ползва — локацията на заявката е град/адрес.
    // Координати = център на града (за радиус при търсене).
    const cityName = String(city).trim();
    const center = cityCenter(cityName);
    const event = await Event.create({
      title,
      description,
      category,
      address,
      city: cityName,
      district: district?.trim() || '',
      scheduledAt: scheduledAt || undefined,
      fromAddress: fromAddress?.trim() || '',
      toAddress: toAddress?.trim() || '',
      items: cleanItems,
      details: details || {},
      location: center ? { lat: center.lat, lng: center.lng } : undefined,
      requiresVerified,
      createdBy: req.user._id,
    });

    res.status(201).json({ event });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Грешка при създаване на събитие' });
  }
});

router.post('/:id/apply', requireAuth, async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({
      error: 'Само доброволци могат да кандидатстват за заявки.',
    });
  }

  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ error: 'Събитието не е намерено' });
  if (event.status !== 'open') {
    return res.status(400).json({ error: 'Заявката вече не приема кандидати' });
  }
  if (event.createdBy.equals(req.user._id)) {
    return res.status(400).json({ error: 'Не можеш да кандидатстваш по собствена заявка' });
  }

  if (event.requiresVerified && req.user.verificationLevel !== 'verified') {
    return res.status(403).json({
      error: 'Тази заявка изисква верифициран профил (лична карта + лице).',
      needsVerification: true,
    });
  }

  if (event.applicants.some((id) => id.equals(req.user._id))) {
    return res.status(400).json({ error: 'Вече си кандидатствал за тази заявка' });
  }

  event.applicants.push(req.user._id);
  await event.save();
  res.json({ event, message: 'Кандидатурата ти е подадена! 🙌' });
});

router.post('/:id/assign', requireAuth, async (req, res) => {
  const { volunteerId } = req.body;
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ error: 'Събитието не е намерено' });
  if (!event.createdBy.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Само създателят може да назначава доброволец' });
  }
  event.assignedVolunteer = volunteerId;
  event.status = 'assigned';
  await event.save();
  res.json({ event });
});

router.patch('/:id/status', requireAuth, async (req, res) => {
  const { status } = req.body;
  const allowed = ['in_progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Невалиден статус' });
  }
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ error: 'Събитието не е намерено' });

  const isOwner = event.createdBy.equals(req.user._id);
  const isAssigned = event.assignedVolunteer?.equals(req.user._id);
  if (!isOwner && !isAssigned && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Нямаш права да променяш тази заявка' });
  }

  event.status = status;
  await event.save();
  res.json({ event });
});

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default router;
