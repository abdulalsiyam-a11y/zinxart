import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface AdminStatus {
  configured: boolean;
  managedByEnv: boolean;
}

interface TokenPayload {
  role: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

const DEFAULT_AUTH_FILE = path.resolve(process.cwd(), 'server', 'data', 'admin-auth.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_FAILED_ATTEMPTS = 6;

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function getSigningKey(): string {
  const fromEnv = (process.env.ADMIN_SESSION_SECRET || '').trim();
  return fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SIGNING_KEY;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function scryptHashPassword(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export class AdminAuthManager {
  private readonly authFilePath: string;
  private readonly failedByKey = new Map<string, number[]>();
  private readonly revokedTokens = new Set<string>();

  constructor(authFilePath: string = DEFAULT_AUTH_FILE) {
    this.authFilePath = authFilePath;
  }

  private readStoredRecord(): AdminAuthRecord | null {
    try {
      if (!fs.existsSync(this.authFilePath)) return null;
      const raw = fs.readFileSync(this.authFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AdminAuthRecord>;
      if (
        typeof parsed.salt === 'string' &&
        typeof parsed.hash === 'string' &&
        parsed.salt.length >= 16 &&
        parsed.hash.length === 128
      ) {
        return {
          salt: parsed.salt,
          hash: parsed.hash,
          createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  private writeStoredRecord(record: AdminAuthRecord): void {
    fs.mkdirSync(path.dirname(this.authFilePath), { recursive: true });
    fs.writeFileSync(this.authFilePath, JSON.stringify(record, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  }

  getStatus(): AdminStatus {
    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      return { configured: true, managedByEnv: true };
    }
    return { configured: Boolean(this.readStoredRecord()), managedByEnv: false };
  }

  isRateLimited(clientKey: string, now = Date.now()): boolean {
    const recent = (this.failedByKey.get(clientKey) || []).filter(
      (stamp) => now - stamp < RATE_WINDOW_MS
    );
    if (recent.length !== (this.failedByKey.get(clientKey)?.length ?? 0)) {
      this.failedByKey.set(clientKey, recent);
    }
    return recent.length >= MAX_FAILED_ATTEMPTS;
  }

  private recordFailure(clientKey: string, now = Date.now()): void {
    const recent = (this.failedByKey.get(clientKey) || []).filter(
      (stamp) => now - stamp < RATE_WINDOW_MS
    );
    recent.push(now);
    this.failedByKey.set(clientKey, recent);
  }

  private clearFailures(clientKey: string): void {
    this.failedByKey.delete(clientKey);
  }

  setupInitialPasscode(password: string): { ok: true; token: string } | { ok: false; status: number; error: string } {
    const trimmed = typeof password === 'string' ? password : '';
    if (getEnvPasscode().length > 0 || this.readStoredRecord()) {
      return { ok: false, status: 403, error: 'Admin password is already configured.' };
    }
    if (trimmed.length < 6 || trimmed.length > 128) {
      return { ok: false, status: 400, error: 'Password must be 6 to 128 characters long.' };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = scryptHashPassword(trimmed, salt).toString('hex');
    this.writeStoredRecord({
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });

    return { ok: true, token: this.issueToken() };
  }

  loginWithPasscode(
    password: string,
    clientKey: string
  ): { ok: true; token: string } | { ok: false; status: number; error: string } {
    if (this.isRateLimited(clientKey)) {
      return {
        ok: false,
        status: 429,
        error: 'Too many failed attempts. Please wait a minute and try again.',
      };
    }

    const candidate = typeof password === 'string' ? password : '';
    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      if (candidate.length > 0 && safeEqualStrings(candidate, envPass)) {
        this.clearFailures(clientKey);
        return { ok: true, token: this.issueToken() };
      }
      this.recordFailure(clientKey);
      return { ok: false, status: 401, error: 'Incorrect password.' };
    }

    const record = this.readStoredRecord();
    if (!record) {
      return {
        ok: false,
        status: 409,
        error: 'Admin password has not been set up yet.',
      };
    }

    if (!candidate) {
      this.recordFailure(clientKey);
      return { ok: false, status: 401, error: 'Incorrect password.' };
    }

    const candidateBuf = scryptHashPassword(candidate, record.salt);
    const expectedBuf = Buffer.from(record.hash, 'hex');
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      this.clearFailures(clientKey);
      return { ok: true, token: this.issueToken() };
    }

    this.recordFailure(clientKey);
    return { ok: false, status: 401, error: 'Incorrect password.' };
  }

  changePasscode(
    currentPassword: string,
    nextPassword: string
  ): { ok: true; token: string } | { ok: false; status: number; error: string } {
    if (getEnvPasscode().length > 0) {
      return {
        ok: false,
        status: 400,
        error: 'Password is managed by server environment configuration.',
      };
    }

    const record = this.readStoredRecord();
    if (!record) {
      return { ok: false, status: 409, error: 'Admin password is not configured yet.' };
    }

    const currentBuf = scryptHashPassword(currentPassword || '', record.salt);
    const expectedBuf = Buffer.from(record.hash, 'hex');
    if (
      currentBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(currentBuf, expectedBuf)
    ) {
      return { ok: false, status: 401, error: 'Current password is incorrect.' };
    }

    if (!nextPassword || nextPassword.length < 6 || nextPassword.length > 128) {
      return { ok: false, status: 400, error: 'New password must be 6 to 128 characters long.' };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = scryptHashPassword(nextPassword, salt).toString('hex');
    this.writeStoredRecord({
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });

    return { ok: true, token: this.issueToken() };
  }

  issueToken(now = Date.now()): string {
    const payload: TokenPayload = {
      role: 'admin',
      jti: crypto.randomBytes(16).toString('hex'),
      iat: now,
      exp: now + SESSION_TTL_MS,
    };
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto
      .createHmac('sha256', getSigningKey())
      .update(encodedPayload)
      .digest('base64url');
    return `${encodedPayload}.${sig}`;
  }

  verifyToken(token: string | undefined | null, now = Date.now()): boolean {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) return false;

    const expectedSig = crypto
      .createHmac('sha256', getSigningKey())
      .update(encodedPayload)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return false;
    }

    try {
      const payload = JSON.parse(base64UrlDecode(encodedPayload)) as Partial<TokenPayload>;
      if (
        payload.role !== 'admin' ||
        typeof payload.jti !== 'string' ||
        typeof payload.exp !== 'number'
      ) {
        return false;
      }
      if (this.revokedTokens.has(payload.jti)) return false;
      return now < payload.exp;
    } catch {
      return false;
    }
  }

  revokeToken(token: string | undefined | null): void {
    if (!token || typeof token !== 'string') return;
    const [encodedPayload] = token.split('.');
    if (!encodedPayload) return;
    try {
      const payload = JSON.parse(base64UrlDecode(encodedPayload)) as Partial<TokenPayload>;
      if (typeof payload.jti === 'string') {
        this.revokedTokens.add(payload.jti);
      }
    } catch {
      // Ignore malformed token on revoke
    }
  }
}

export const adminAuth = new AdminAuthManager();
