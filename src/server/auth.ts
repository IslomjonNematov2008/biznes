import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

const HASH_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, HASH_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, HASH_KEYLEN);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createSession(userId: number): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString(); // 12 hours
  db.prepare(
    `INSERT INTO admin_sessions (token, user_id, expires_at) VALUES (?, ?, ?)`
  ).run(token, userId, expiresAt);
  return { token, expiresAt };
}

export function deleteSession(token: string): void {
  db.prepare(`DELETE FROM admin_sessions WHERE token = ?`).run(token);
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AuthenticatedUser;
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length < 32) {
    res.status(401).json({ error: 'Invalid session token' });
    return;
  }

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, r.name AS role, s.expires_at
       FROM admin_sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token = ?`
    )
    .get(token) as
    | { id: number; name: string; email: string; role: string; expires_at: string }
    | undefined;

  if (!row) {
    res.status(401).json({ error: 'Session not found or expired' });
    return;
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    deleteSession(token);
    res.status(401).json({ error: 'Session expired' });
    return;
  }

  if (row.role !== 'admin' && row.role !== 'manager') {
    res.status(403).json({ error: 'Insufficient permissions' });
    return;
  }

  req.adminUser = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
  };
  next();
}
