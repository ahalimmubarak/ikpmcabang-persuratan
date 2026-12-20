import { fail, redirect } from '@sveltejs/kit';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import { incomingLetterTracking, letters, numberCounters } from '#lib/server/db/schema.js';
import { ensureCounterRow } from '#lib/server/numbering.js';
import { saveUploadedFile } from '#lib/server/storage.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const incomingSchema = z.object({
	originNumber: z.string().trim().min(1, 'Nomor surat asal wajib diisi'),
	dateMasehi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal surat tidak valid'),
	sender: z.string().trim().min(2, 'Pengirim wajib diisi'),
	subject: z.string().trim().min(2, 'Perihal wajib diisi'),
	attachment: z.string().trim().default('-'),
	summary: z.string().trim().default(''),
	tags: z.string().trim().default('')
});

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');
	return {};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');

		const formData = await request.formData();
		const parsed = incomingSchema.safeParse({
			originNumber: formData.get('originNumber'),
			dateMasehi: formData.get('dateMasehi'),
			sender: formData.get('sender'),
			subject: formData.get('subject'),
			attachment: formData.get('attachment') || '-',
			summary: formData.get('summary') || '',
			tags: formData.get('tags') || ''
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message || 'Data tidak valid.' });
		}

		const year = Number(parsed.data.dateMasehi.split('-')[0]) || new Date().getFullYear();
		await ensureCounterRow(year, 'AGENDA');

		let createdId = 0;
		let agendaNumber = '';

		try {
			await db.transaction(async (tx) => {
				const [rows] = await tx.execute(
					sql`SELECT id, last_number FROM number_counters WHERE year = ${year} AND scope_key = 'AGENDA' FOR UPDATE`
				);
				const list = rows as unknown as Array<{ id: number; last_number: number }>;
				const nextSeq = (list[0]?.last_number ?? 0) + 1;

				await tx
					.update(numberCounters)
					.set({ lastNumber: nextSeq, updatedAt: new Date() })
					.where(and(eq(numberCounters.year, year), eq(numberCounters.scopeKey, 'AGENDA')));

				agendaNumber = `AG-${year}-${String(nextSeq).padStart(4, '0')}`;

				const [ins] = await tx
					.insert(letters)
					.values({
						direction: 'incoming',
						letterNumber: parsed.data.originNumber,
						sequenceNumber: nextSeq,
						year,
						dateMasehi: parsed.data.dateMasehi,
						dateHijri: '',
						hijriOffset: 0,
						subject: parsed.data.subject,
						attachment: parsed.data.attachment,
						party: parsed.data.sender,
						contentJson: { summary: parsed.data.summary },
						paperSize: 'A4',
						status: 'received',
						tags: parsed.data.tags,
						isManualNumber: true
					})
					.$returningId();

				createdId = ins.id;

				await tx.insert(incomingLetterTracking).values({
					letterId: createdId,
					agendaNumber,
					chairmanNotes: ''
				});
			});
		} catch (err) {
			const e = err as { message?: string; code?: string; cause?: { code?: string; message?: string } };
			const msg = e?.message || '';
			const causeMsg = e?.cause?.message || '';
			if (
				e?.code === 'ER_DUP_ENTRY' ||
				e?.cause?.code === 'ER_DUP_ENTRY' ||
				msg.includes('Duplicate entry') ||
				causeMsg.includes('Duplicate entry')
			) {
				return fail(400, { error: `Nomor surat "${parsed.data.originNumber}" sudah pernah dicatat.` });
			}
			return fail(500, { error: causeMsg || msg || 'Gagal menyimpan surat masuk.' });
		}

		// Upload scan jika dilampirkan
		const scanFile = formData.get('scanFile');
		if (scanFile instanceof File && scanFile.size > 0) {
			try {
				await saveUploadedFile({
					file: scanFile,
					category: 'scan',
					letterId: createdId,
					allowedKinds: ['pdf', 'png', 'jpg', 'webp']
				});
			} catch (err) {
				// Surat sudah tersimpan, beri tahu jika upload gagal
				return fail(400, {
					error: `Surat tersimpan (${agendaNumber}), tetapi upload scan gagal: ${err instanceof Error ? err.message : 'Error'}`
				});
			}
		}

		await logActivity({
			userId: locals.user.id,
			action: 'CREATE_INCOMING_LETTER',
			entityType: 'letters',
			entityId: createdId,
			summary: `Mencatat surat masuk ${agendaNumber} dari "${parsed.data.sender}" (${parsed.data.subject})`,
			ipAddress: locals.clientIp
		});

		throw redirect(303, `/surat-masuk/${createdId}`);
	}
};
