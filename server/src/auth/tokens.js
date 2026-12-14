import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const REFRESH_COOKIE = 'refresh_token';

export function signAccessToken(user) {
  return jwt.sign({ email: user.email }, config.jwtAccessSecret, {
    subject: user.id,
    expiresIn: config.accessTtlSeconds,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtAccessSecret);
}

export function signRefreshToken(userId) {
  const token = jwt.sign({}, config.jwtRefreshSecret, {
    subject: userId,
    jwtid: crypto.randomUUID(),
    expiresIn: config.refreshTtlSeconds,
  });
  const expiresAt = new Date(Date.now() + config.refreshTtlSeconds * 1000);
  return { token, expiresAt };
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwtRefreshSecret);
}

// Refresh tokens are stored hashed so a database leak cannot be replayed.
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: config.refreshTtlSeconds * 1000,
  };
}
