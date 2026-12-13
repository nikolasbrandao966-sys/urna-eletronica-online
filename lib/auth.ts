import crypto from 'node:crypto';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim() || 'urna2026';
const SECRET = process.env.AUTH_SECRET?.trim() || `urna::${ADMIN_PASSWORD}`;
export const ADMIN_COOKIE = 'urna_admin';
const MAX_AGE = 60 * 60 * 8; // 8 horas

function sign(payload: string): string {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function passwordOk(password: string): boolean {
  const a = Buffer.from(password ?? '');
  const b = Buffer.from(ADMIN_PASSWORD);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + MAX_AGE * 1000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = sign(payload);
  if (expected.length !== signature.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: number };
    return typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function defaultPasswordInUse(): boolean {
  return ADMIN_PASSWORD === 'urna2026';
}
