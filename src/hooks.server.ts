import '#lib/server/env.js';
import { redirect } from '@sveltejs/kit';
import type { Cookies } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { users } from '#lib/server/db/schema.js';
import { SESSION_COOKIE_NAME, verifySessionToken } from '#lib/server/auth.js';

const PUBLIC_PATHS = ['/login', '/health', '/verifikasi', '/api/public/app-logo', '/logo-ikpm.png'];

interface HandleEvent {
	cookies: Cookies;
	locals: App.Locals;
	url: URL;
	request: Request;
	getClientAddress: () => string;
}

export async function handle({
	event,
	resolve
}: {
	event: HandleEvent;
	resolve: (event: HandleEvent) => Promise<Response>;
}): Promise<Response> {
	// Ambil IP klien (memperhatikan proxy X-Forwarded-For jika adapter-node dikonfigurasi)
	let clientIp = 'unknown';
	try {
		clientIp = event.getClientAddress();
	} catch {
		clientIp = event.request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
	}
	event.locals.clientIp = clientIp;
	event.locals.user = null;

	const token = event.cookies.get(SESSION_COOKIE_NAME);
	if (token) {
		const payload = verifySessionToken(token);
		if (payload) {
			const [user] = await db
				.select({
					id: users.id,
					username: users.username,
					mustChangePassword: users.mustChangePassword
				})
				.from(users)
				.where(eq(users.id, payload.uid))
				.limit(1);

			if (user) {
				event.locals.user = user;
			}
		}
	}

	const pathname = event.url.pathname;
	const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));

	if (!isPublic && !event.locals.user) {
		if (pathname.startsWith('/api/')) {
			return new Response(JSON.stringify({ error: 'Tidak terautentikasi.' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' }
			});
		}
		throw redirect(303, '/login');
	}

	if (
		event.locals.user?.mustChangePassword &&
		pathname !== '/ganti-password' &&
		pathname !== '/logout' &&
		pathname !== '/health'
	) {
		throw redirect(303, '/ganti-password');
	}

	const response = await resolve(event);

	// Header keamanan dasar
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	if (
		event.url.protocol === 'https:' ||
		event.request.headers.get('x-forwarded-proto') === 'https'
	) {
		response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	}
	response.headers.set(
		'Content-Security-Policy',
		"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'self';"
	);

	return response;
};
