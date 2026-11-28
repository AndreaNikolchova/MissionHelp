import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';

async function loadUserFromHeader(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const payload = verifyToken(token);
  return User.findById(payload.id);
}

/**
 * Изисква валиден JWT. Слага req.user (пълния документ).
 */
export async function requireAuth(req, res, next) {
  try {
    const user = await loadUserFromHeader(req);
    if (!user) {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Липсва токен за достъп' });
      }
      return res.status(401).json({ error: 'Потребителят не съществува' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Невалиден или изтекъл токен' });
  }
}

/**
 * Ако има валиден JWT — слага req.user; иначе продължава като гост.
 */
export async function optionalAuth(req, res, next) {
  try {
    req.user = await loadUserFromHeader(req);
  } catch {
    req.user = null;
  }
  next();
}

/**
 * Изисква определена роля (напр. requireRole('admin')).
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Нямаш права за това действие' });
    }
    next();
  };
}

/**
 * Изисква профилът да е верифициран (за чувствителни задачи).
 */
export function requireVerified(req, res, next) {
  if (req.user?.verificationLevel !== 'verified') {
    return res.status(403).json({
      error: 'Тази задача изисква верифициран профил (лична карта + лице).',
      needsVerification: true,
    });
  }
  next();
}
