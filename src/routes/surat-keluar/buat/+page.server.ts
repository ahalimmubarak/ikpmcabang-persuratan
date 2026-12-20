import crypto from 'node:crypto';
import { fail, redirect } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import {
	events,
	letters,
	letterTypes,
	organizationSettings,
	sections,
	signers
} from '#lib/server/db/schema.js';
import { allocateNextLetterNumber, assertUniqueLetterNumber, ensureCounterForParams } from '#lib/server/numbering.js';
import { toHijriDate } from '#lib/utils/date.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const createSchema = z.object({
	letterTypeId: z.coerce.number().int().positive(),
	sectionId: z.coerce.number().int().positive(),
	dateMasehi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid'),
	hijriOffset: z.coerce.number().int().min(-1).max(1),
	subject: z.string().trim().min(2, 'Perihal wajib diisi'),
	attachment: z.string().trim().default('-'),
	paperSize: z.enum(['A4', 'F4']),
	isManualNumber: z.boolean(),
	manualLetterNumber: z.string().trim().default(''),
	tags: z.string().trim().default(''),
	intent: z.enum(['draft', 'final']),
	contentJson: z.string()
});

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');

	const [org] = await db.select().from(organizationSettings).limit(1);
	const activeTypes = await db
		.select()
		.from(letterTypes)
		.where(eq(letterTypes.isActive, true))
		.orderBy(asc(letterTypes.code));
	const activeSections = await db
		.select()
		.from(sections)
		.where(eq(sections.isActive, true))
		.orderBy(asc(sections.code));
	const activeSigners = await db
		.select()
		.from(signers)
		.where(eq(signers.isActive, true))
		.orderBy(asc(signers.id));

	return {
		org: org ?? null,
		letterTypes: activeTypes,
		sections: activeSections,
		signers: activeSigners
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const parsed = createSchema.safeParse({
			letterTypeId: formData.get('letterTypeId'),
			sectionId: formData.get('sectionId'),
			dateMasehi: formData.get('dateMasehi'),
			hijriOffset: formData.get('hijriOffset'),
			subject: formData.get('subject'),
			attachment: formData.get('attachment') || '-',
			paperSize: formData.get('paperSize'),
			isManualNumber: formData.get('isManualNumber') === 'on',
			manualLetterNumber: formData.get('manualLetterNumber') || '',
			tags: formData.get('tags') || '',
			intent: formData.get('intent') === 'final' ? 'final' : 'draft',
			contentJson: formData.get('contentJson') || '{}'
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message || 'Input tidak valid.' });
		}

		let parsedContent: Record<string, unknown> = {};
		try {
			parsedContent = JSON.parse(parsed.data.contentJson);
		} catch {
			return fail(400, { error: 'Format isi surat tidak valid.' });
		}

		const recipientName = String(parsedContent.recipientName || '').trim() || '-';
		const [year, month] = parsed.data.dateMasehi.split('-').map(Number);
		const dateHijri = toHijriDate(parsed.data.dateMasehi, parsed.data.hijriOffset);

		if (parsed.data.isManualNumber && !parsed.data.manualLetterNumber) {
			return fail(400, { error: 'Nomor surat manual wajib diisi jika opsi "pakai nomor tertentu" dipilih.' });
		}

		let createdId = 0;
		let assignedNumber: string | null = null;

		try {
			if (!parsed.data.isManualNumber && parsed.data.intent === 'final') {
				await ensureCounterForParams({
					year,
					month,
					sectionId: parsed.data.sectionId,
					letterTypeId: parsed.data.letterTypeId
				});
			}
			await db.transaction(async (tx) => {
				let seqNum: number | null = null;

				if (parsed.data.isManualNumber) {
					assignedNumber = parsed.data.manualLetterNumber.replace(/\s+/g, '');
					const maybeSeq = Number(assignedNumber.split('/')[0]);
					if (Number.isInteger(maybeSeq) && maybeSeq > 0) seqNum = maybeSeq;
				} else if (parsed.data.intent === 'final') {
					const allocated = await allocateNextLetterNumber(tx, {
						year,
						month,
						sectionId: parsed.data.sectionId,
						letterTypeId: parsed.data.letterTypeId
					});
					assignedNumber = allocated.formattedNumber;
					seqNum = allocated.sequenceNumber;
				}

				await assertUniqueLetterNumber(tx, assignedNumber);

				const [ins] = await tx
					.insert(letters)
					.values({
						direction: 'outgoing',
						letterTypeId: parsed.data.letterTypeId,
						sectionId: parsed.data.sectionId,
						letterNumber: assignedNumber,
						sequenceNumber: seqNum,
						year,
						dateMasehi: parsed.data.dateMasehi,
						dateHijri,
						hijriOffset: parsed.data.hijriOffset,
						subject: parsed.data.subject,
						attachment: parsed.data.attachment,
						party: recipientName,
						contentJson: parsedContent,
						paperSize: parsed.data.paperSize,
						status: parsed.data.intent,
						tags: parsed.data.tags,
						isManualNumber: parsed.data.isManualNumber,
						verificationToken:
							parsed.data.intent === 'final' ? crypto.randomBytes(16).toString('hex') : null
					})
					.$returningId();

				createdId = ins.id;

				// Jika ada detail acara, otomatis catat ke tabel events untuk Kalender Agenda
				if (parsedContent.hasEventDetails && parsedContent.eventDate) {
					await tx.insert(events).values({
						letterId: createdId,
						title: String(parsedContent.eventName || parsed.data.subject),
						eventDate: String(parsedContent.eventDate),
						startTime: String(parsedContent.eventTime || ''),
						location: String(parsedContent.eventLocation || ''),
						notes: `Dari surat keluar: ${assignedNumber || parsed.data.subject}`
					});
				}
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
				return fail(400, { error: `Nomor surat "${assignedNumber}" sudah terdaftar. Gunakan nomor lain.` });
			}
			return fail(500, { error: causeMsg || msg || 'Gagal menyimpan surat keluar.' });
		}

		await logActivity({
			userId: locals.user.id,
			action: 'CREATE_OUTGOING_LETTER',
			entityType: 'letters',
			entityId: createdId,
			summary: `Membuat surat keluar "${parsed.data.subject}" (${parsed.data.intent}${assignedNumber ? `, No: ${assignedNumber}` : ''})`,
			ipAddress: locals.clientIp
		});

		throw redirect(303, `/surat-keluar/${createdId}`);
	}
};
