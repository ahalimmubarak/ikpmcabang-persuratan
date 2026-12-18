import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import { users } from '#lib/server/db/schema.js';
import {
	checkLoginRateLimit,
	recordFailedLogin,
	resetLoginRateLimit,
	setSessionCookie,
	signSessionToken,
	verifyPassword
} from '#lib/server/auth.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const loginSchema = z.object({
	username: z.string().trim().min(1, 'Username wajib diisi'),
	password: z.string().min(1, 'Password wajib diisi')
});

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) {
		throw redirect(303, '/');
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, locals, url }) => {
		const ip = locals.clientIp;
		const rateCheck = checkLoginRateLimit(ip);
		if (!rateCheck.allowed) {
			return fail(429, {
				error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rateCheck.retryAfterMinutes} menit.`
			});
		}

		const formData = await request.formData();
		const parsed = loginSchema.safeParse({
			username: formData.get('username'),
			password: formData.get('password')
		});

		if (!parsed.success) {
			return fail(400, {
				error: parsed.error.issues[0]?.message || 'Data login tidak valid.'
			});
		}

		const [user] = await db
			.select()
			.from(users)
			.where(eq(users.username, parsed.data.username))
			.limit(1);

		if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
			recordFailedLogin(ip);
			await logActivity({
				action: 'LOGIN_FAILED',
				entityType: 'auth',
				summary: `Percobaan login gagal untuk username "${parsed.data.username}"`,
				ipAddress: ip
			});
			return fail(401, { error: 'Username atau password salah.' });
		}

		resetLoginRateLimit(ip);
		const token = signSessionToken(user.id, user.username);
		const isHttps =
			url.protocol === 'https:' ||
			request.headers.get('x-forwarded-proto') === 'https' ||
			(process.env.ORIGIN?.startsWith('https://') ?? false);

		setSessionCookie(cookies, token, isHttps);

		await logActivity({
			userId: user.id,
			action: 'LOGIN',
			entityType: 'auth',
			entityId: user.id,
			summary: `Sekretaris "${user.username}" berhasil masuk`,
			ipAddress: ip
		});

		if (user.mustChangePassword) {
			throw redirect(303, '/ganti-password');
		}
		throw redirect(303, '/');
	}
};
