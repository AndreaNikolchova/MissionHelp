import { Router } from 'express';
import { Verification } from '../models/Verification.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { saveBase64Image } from '../utils/images.js';
import { validateEGN } from '../utils/egn.js';
import { sendVerifiedEmail } from '../utils/mail.js';

const router = Router();

/**
 * POST /api/verification
 * Доброволецът праща снимка на лична карта + селфи + резултатите от клиентския AI.
 * body: {
 *   idCardImage: base64,
 *   selfieImage: base64,
 *   ocr: { fullName, egn, documentNumber, rawText },
 *   faceMatch: { distance, score, matched }
 * }
 */
router.post('/', requireAuth, async (req, res) => {
  try {
    const { idCardImage, selfieImage, ocr = {}, faceMatch = {} } = req.body;
    if (!idCardImage || !selfieImage) {
      return res.status(400).json({ error: 'Нужни са снимка на лична карта и селфи' });
    }

    const idCardImageUrl = saveBase64Image(idCardImage, 'id');
    const selfieImageUrl = saveBase64Image(selfieImage, 'selfie');

    const egnValid = validateEGN(ocr.egn);

    // Праг на съвпадение от .env
    const threshold = parseFloat(process.env.FACE_MATCH_THRESHOLD || '0.5');
    const distance = typeof faceMatch.distance === 'number' ? faceMatch.distance : null;
    const matched =
      typeof faceMatch.matched === 'boolean'
        ? faceMatch.matched
        : distance != null
          ? distance <= threshold
          : false;

    // Авто-одобрение: лицата съвпадат уверено И ЕГН е валидно
    const autoApprove = matched && egnValid && distance != null && distance <= threshold;

    const verification = await Verification.create({
      user: req.user._id,
      idCardImageUrl,
      selfieImageUrl,
      ocr: {
        fullName: ocr.fullName,
        egn: ocr.egn,
        documentNumber: ocr.documentNumber,
        rawText: ocr.rawText,
      },
      faceMatch: {
        distance,
        score: typeof faceMatch.score === 'number' ? faceMatch.score : null,
        matched,
      },
      egnValid,
      status: autoApprove ? 'approved' : 'pending',
      decisionMethod: autoApprove ? 'auto' : null,
    });

    // Обновяваме статуса на потребителя
    const user = await User.findById(req.user._id);
    user.verificationStatus = autoApprove ? 'approved' : 'pending';
    if (autoApprove) user.verificationLevel = 'verified';
    await user.save();

    if (autoApprove) {
      sendVerifiedEmail(user).catch(() => {});
    }

    res.status(201).json({
      verification,
      user: user.toPublic(),
      autoApproved: autoApprove,
      message: autoApprove
        ? 'Профилът ти е автоматично верифициран! ✅'
        : 'Заявката е приета и чака преглед от администратор. ⏳',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Грешка при верификация' });
  }
});

// GET /api/verification/mine — моята последна заявка
router.get('/mine', requireAuth, async (req, res) => {
  const v = await Verification.findOne({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ verification: v });
});

export default router;
