import crypto from 'node:crypto';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim() || '';
const SECRET =
  process.env.AUTH_SECRET?.trim() ||
  (ADMIN_PASSWORD ? `urna::${ADMIN_PASSWORD}` : crypto.randomBytes(32).toString('hex'));

export const ADMIN_COOKIE = 'urna_admin';
const MAX_AGE = 60 * 60 * 8; // 8 horas

/** O painel só abre quando ADMIN_PASSWORD está definida no ambiente. */
export function panelConfigurado(): boolean {
  return ADMIN_PASSWORD.length >= 6;
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function passwordOk(password: string): boolean {
  if (!panelConfigurado()) return false;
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
