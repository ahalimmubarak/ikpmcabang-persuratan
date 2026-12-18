import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import { users } from '#lib/server/db/schema.js';
import { hashPassword, verifyPassword } from '#lib/server/auth.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, 'Password saat ini wajib diisi'),
		newPassword: z.string().min(8, 'Password baru minimal 8 karakter'),
		confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi')
	})
	.refine((d) => d.newPassword === d.confirmPassword, {
		message: 'Konfirmasi password tidak cocok.',
		path: ['confirmPassword']
	});

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');
	return { mustChangePassword: locals.user.mustChangePassword };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');

		const formData = await request.formData();
		const parsed = changePasswordSchema.safeParse({
			currentPassword: formData.get('currentPassword'),
			newPassword: formData.get('newPassword'),
			confirmPassword: formData.get('confirmPassword')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message || 'Input tidak valid.' });
		}

		const [user] = await db.select().from(users).where(eq(users.id, locals.user.id)).limit(1);
		if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
			return fail(400, { error: 'Password saat ini salah.' });
		}

		if (parsed.data.currentPassword === parsed.data.newPassword) {
			return fail(400, { error: 'Password baru tidak boleh sama dengan password lama.' });
		}

		const newHash = await hashPassword(parsed.data.newPassword);
		await db
			.update(users)
			.set({ passwordHash: newHash, mustChangePassword: false, updatedAt: new Date() })
			.where(eq(users.id, user.id));

		await logActivity({
			userId: user.id,
			action: 'CHANGE_PASSWORD',
			entityType: 'user',
			entityId: user.id,
			summary: 'Password akun berhasil diperbarui',
			ipAddress: locals.clientIp
		});

		throw redirect(303, '/');
	}
};
