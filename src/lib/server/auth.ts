import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Cookies } from '@sveltejs/kit';

export const SESSION_COOKIE_NAME = 'ikpm_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function getSessionSecret(): string {
	const secret = process.env.SESSION_SECRET;
	if (!secret || secret.length < 32) {
		if (process.env.NODE_ENV === 'production') {
			throw new Error(
				'[Auth] SESSION_SECRET wajib diisi minimal 32 karakter pada lingkungan produksi!'
			);
		}
		return secret || 'dev-fallback-secret-change-in-production-32chars';
	}
	return secret;
}

export interface SessionPayload {
	uid: number;
	usr: string;
	exp: number;
}

export function signSessionToken(userId: number, username: string): string {
	const payload: SessionPayload = {
		uid: userId,
		usr: username,
		exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
	};
	const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
	const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
	return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
	if (!token || !token.includes('.')) return null;
	const parts = token.split('.');
	if (parts.length !== 2) return null;
	const [encoded, sig] = parts;

	const expectedSig = crypto
		.createHmac('sha256', getSessionSecret())
		.update(encoded)
		.digest('base64url');

	const sigBuf = Buffer.from(sig);
	const expectedBuf = Buffer.from(expectedSig);
	if (sigBuf.length !== expectedBuf.length) return null;
	if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

	try {
		const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
		if (!payload.uid || !payload.usr || !payload.exp) return null;
		if (payload.exp < Math.floor(Date.now() / 1000)) return null;
		return payload;
	} catch {
		return null;
	}
}

export function setSessionCookie(cookies: Cookies, token: string, isSecure: boolean) {
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: isSecure,
		maxAge: SESSION_MAX_AGE_SECONDS
	});
}

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export async function hashPassword(password: string): Promise<string> {
	return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
	return bcrypt.compare(password, hash);
}

// Rate limiter login berbasis IP (maks 5 percobaan gagal per 15 menit)
interface RateLimitEntry {
	count: number;
	resetAt: number;
}

const loginAttempts = new Map<string, RateLimitEntry>();
const MAX_LOGIN_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterMinutes: number } {
	const now = Date.now();
	const entry = loginAttempts.get(ip);
	if (!entry) return { allowed: true, retryAfterMinutes: 0 };

	if (now > entry.resetAt) {
		loginAttempts.delete(ip);
		return { allowed: true, retryAfterMinutes: 0 };
	}

	if (entry.count >= MAX_LOGIN_ATTEMPTS) {
		const remaining = Math.ceil((entry.resetAt - now) / 60000);
		return { allowed: false, retryAfterMinutes: Math.max(1, remaining) };
	}

	return { allowed: true, retryAfterMinutes: 0 };
}

export function recordFailedLogin(ip: string) {
	const now = Date.now();
	// Bersihkan entri kedaluwarsa jika map membesar agar memori tetap terkendali
	if (loginAttempts.size > 1000) {
		for (const [key, val] of loginAttempts.entries()) {
			if (now > val.resetAt) loginAttempts.delete(key);
		}
	}
	const entry = loginAttempts.get(ip);
	if (!entry || now > entry.resetAt) {
		loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
	} else {
		entry.count += 1;
	}
}

export function resetLoginRateLimit(ip: string) {
	loginAttempts.delete(ip);
}
