import { redirect } from '@sveltejs/kit';
import { clearSessionCookie } from '#lib/server/auth.js';
import { logActivity } from '#lib/server/audit.js';
import type { RequestHandler } from './$types.js';

export const POST: RequestHandler = async ({ cookies, locals }) => {
	if (locals.user) {
		await logActivity({
			userId: locals.user.id,
			action: 'LOGOUT',
			entityType: 'auth',
			entityId: locals.user.id,
			summary: `Sekretaris "${locals.user.username}" keluar dari sistem`,
			ipAddress: locals.clientIp
		});
	}
	clearSessionCookie(cookies);
	throw redirect(303, '/login');
};
