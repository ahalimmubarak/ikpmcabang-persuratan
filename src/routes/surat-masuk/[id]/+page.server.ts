import { error, fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import { incomingLetterTracking, letterFiles, letters } from '#lib/server/db/schema.js';
import { saveUploadedFile } from '#lib/server/storage.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const trackingSchema = z.object({
	status: z.enum(['received', 'reported', 'followed_up', 'completed']),
	reportedAt: z.string().trim().default(''),
	chairmanNotes: z.string().trim().default('')
});

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.user) throw redirect(303, '/login');
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) throw error(404, 'Surat tidak ditemukan.');

	const [letter] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
	if (!letter || letter.direction !== 'incoming') throw error(404, 'Surat masuk tidak ditemukan.');

	const [tracking] = await db
		.select()
		.from(incomingLetterTracking)
		.where(eq(incomingLetterTracking.letterId, id))
		.limit(1);

	const files = await db.select().from(letterFiles).where(eq(letterFiles.letterId, id));

	return {
		letter,
		tracking: tracking ?? null,
		files
	};
};

export const actions: Actions = {
	updateTracking: async ({ params, request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const formData = await request.formData();

		const parsed = trackingSchema.safeParse({
			status: formData.get('status'),
			reportedAt: formData.get('reportedAt') || '',
			chairmanNotes: formData.get('chairmanNotes') || ''
		});

		if (!parsed.success) {
			return fail(400, { error: 'Status pelaporan tidak valid.' });
		}

		const reportedDate = parsed.data.reportedAt ? new Date(parsed.data.reportedAt) : null;

		await db.transaction(async (tx) => {
			await tx
				.update(letters)
				.set({ status: parsed.data.status, updatedAt: new Date() })
				.where(eq(letters.id, id));

			await tx
				.update(incomingLetterTracking)
				.set({
					reportedAt: reportedDate,
					chairmanNotes: parsed.data.chairmanNotes,
					updatedAt: new Date()
				})
				.where(eq(incomingLetterTracking.letterId, id));
		});

		await logActivity({
			userId: locals.user.id,
			action: 'UPDATE_INCOMING_STATUS',
			entityType: 'letters',
			entityId: id,
			summary: `Mengubah status surat masuk #${id} menjadi "${parsed.data.status}"`,
			ipAddress: locals.clientIp
		});

		return { success: 'Status pelaporan dan arahan Ketua berhasil disimpan.' };
	},

	uploadScan: async ({ params, request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const formData = await request.formData();
		const file = formData.get('scanFile');

		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { error: 'Pilih berkas scan terlebih dahulu.' });
		}

		try {
			await saveUploadedFile({
				file,
				category: 'scan',
				letterId: id,
				allowedKinds: ['pdf', 'png', 'jpg', 'webp']
			});
		} catch (err) {
			return fail(400, { error: err instanceof Error ? err.message : 'Gagal mengunggah scan.' });
		}

		await logActivity({
			userId: locals.user.id,
			action: 'UPLOAD_INCOMING_SCAN',
			entityType: 'letters',
			entityId: id,
			summary: `Mengunggah scan baru untuk surat masuk #${id}`,
			ipAddress: locals.clientIp
		});

		return { success: 'Berkas scan berhasil diunggah.' };
	}
};
