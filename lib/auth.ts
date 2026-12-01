import { createHash, randomBytes } from 'crypto';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = createHash('sha256').update(salt + password).digest('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const attempt = createHash('sha256').update(salt + password).digest('hex');
  return attempt === hash;
}

export function generateId(prefix: string = 'id'): string {
  return `${prefix}_${Date.now()}_${randomBytes(4).toString('hex')}`;
}
