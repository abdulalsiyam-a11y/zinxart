import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

export interface VerifiedFirebaseAdmin {
  uid: string;
  email: string;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const BOOTSTRAPPED_ADMIN_EMAIL = 'abdulalsiyam@gmail.com';

let certCache: CertCache | null = null;

function readConfiguredProjectId(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: unknown };
    if (typeof raw.projectId === 'string' && raw.projectId.trim()) {
      return raw.projectId.trim();
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const jsonStr = Buffer.from(segment, 'base64url').toString('utf8');
    return JSON.parse(jsonStr) as T;
  } catch {
    return null;
  }
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && now < certCache.expiresAt) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase public certificates.');
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheHeader = res.headers.get('cache-control') || '';
  const match = /max-age=(\d+)/i.exec(cacheHeader);
  const maxAgeSec = match ? Math.max(60, Number.parseInt(match[1], 10)) : 3600;

  certCache = {
    certs,
    expiresAt: now + maxAgeSec * 1000,
  };
  return certs;
}

export async function verifyFirebaseAdminIdToken(
  token: string | null | undefined,
  projectIdOverride?: string
): Promise<VerifiedFirebaseAdmin | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const projectId = projectIdOverride || readConfiguredProjectId();
  if (!projectId) return null;

  const [encodedHeader, encodedPayload, encodedSig] = parts;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(encodedHeader);
  const payload = decodeBase64UrlJson<{
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    email?: unknown;
    email_verified?: unknown;
  }>(encodedPayload);

  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
  if (payload.email_verified !== true) return null;
  if (typeof payload.email !== 'string' || payload.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
    return null;
  }

  try {
    const certs = await fetchGooglePublicCerts();
    const pem = certs[header.kid];
    if (!pem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();

    const sigBuffer = Buffer.from(encodedSig, 'base64url');
    if (!verifier.verify(pem, sigBuffer)) return null;

    return {
      uid: payload.sub,
      email: payload.email,
    };
  } catch {
    return null;
  }
}
