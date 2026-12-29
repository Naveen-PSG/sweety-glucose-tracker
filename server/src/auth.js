import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { HttpError } from './errors.js';

export function createToken(userId) {
  return jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    expiresIn: config.jwtExpiresIn,
  });
}

// Middleware for routes that need a logged-in user. Sets req.userId.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  try {
    if (scheme !== 'Bearer') throw new Error('No token');
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = Number(payload.sub);
  } catch {
    return next(new HttpError(401, 'Please log in to continue.'));
  }
  next();
}
