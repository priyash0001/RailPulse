import crypto from 'crypto';
import type { ShareTokenData } from '@railpulse/types';
import { config } from './config.ts';
import { ApiError } from './errors.ts';

type SharePayload = Omit<ShareTokenData, 'token'>;

function signingSecret(): string {
  const secret = (process.env.SHARE_TOKEN_SECRET || config.railwayApiKey || '').trim();
  if (secret) return secret;
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new ApiError(500, 'SHARE_UNAVAILABLE', 'Share links are not configured on this server.');
  }
  return 'railpulse-local-share-secret';
}

function sign(body: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(body).digest('base64url');
}

export function encodeShareToken(payload: SharePayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${sign(body, signingSecret())}`;
}

export function decodeShareToken(token: string): ShareTokenData {
  const [body, signature] = String(token || '').split('.');
  if (!body || !signature) {
    throw new ApiError(404, 'SHARE_NOT_FOUND', 'This share link is invalid or has expired.');
  }

  const expected = sign(body, signingSecret());
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
    throw new ApiError(404, 'SHARE_NOT_FOUND', 'This share link is invalid or has expired.');
  }

  let payload: SharePayload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SharePayload;
  } catch {
    throw new ApiError(404, 'SHARE_NOT_FOUND', 'This share link is invalid or has expired.');
  }

  if (!payload?.trainNumber || !payload.expiresAt) {
    throw new ApiError(404, 'SHARE_NOT_FOUND', 'This share link is invalid or has expired.');
  }

  if (new Date(payload.expiresAt).getTime() < Date.now()) {
    throw new ApiError(410, 'SHARE_EXPIRED', 'This share link has expired.');
  }

  return { ...payload, token };
}
