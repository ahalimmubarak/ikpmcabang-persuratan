import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { error, fail, redirect } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import {
	events,
	letterFiles,
	letters,
	letterTypes,
	organizationSettings,
	sections,
	signers
} from '#lib/server/db/schema.js';
import { allocateNextLetterNumber, assertUniqueLetterNumber, ensureCounterForParams } from '#lib/server/numbering.js';
import { resolveSafeUploadPath, saveUploadedFile } from '#lib/server/storage.js';
import { stampQrOnPdf, type PdfQrStampMode } from '#lib/server/export/pdf-qr-stamp.js';
import { toHijriDate } from '#lib/utils/date.js';
import { logActivity } from '#lib/server/audit.js';
import { runLetterQaCheck } from '#lib/server/qa-check.js';
import type { Actions, PageServerLoad } from './$types.js';

const updateSchema = z.object({
	letterTypeId: z.coerce.number().int().positive(),
	sectionId: z.coerce.number().int().positive(),
	dateMasehi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	hijriOffset: z.coerce.number().int().min(-1).max(1),
	subject: z.string().trim().min(2),
	attachment: z.string().trim().default('-'),
	paperSize: z.enum(['A4', 'F4']),
	isManualNumber: z.boolean(),
	manualLetterNumber: z.string().trim().default(''),
	tags: z.string().trim().default(''),
	intent: z.enum(['draft', 'final']),
	contentJson: z.string()
});

export const load: PageServerLoad = async ({ params, locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) throw error(404, 'Surat tidak ditemukan.');

	const [letter] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
	if (!letter || letter.direction !== 'outgoing') throw error(404, 'Surat keluar tidak ditemukan.');

	// Pastikan surat final lama yang belum punya token verifikasi langsung dibuatkan token
	let verificationToken = letter.verificationToken;
	if (!verificationToken && letter.status === 'final') {
		verificationToken = crypto.randomBytes(16).toString('hex');
		await db
			.update(letters)
			.set({ verificationToken })
			.where(eq(letters.id, id));
		letter.verificationToken = verificationToken;
	}

	const baseOrigin = (process.env.ORIGIN || url.origin).replace(/\/$/, '');
	const verificationUrl = verificationToken ? `${baseOrigin}/verifikasi/${verificationToken}` : '';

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
	const files = await db.select().from(letterFiles).where(eq(letterFiles.letterId, id));

	const qaWarnings = runLetterQaCheck({
		letterNumber: letter.letterNumber,
		status: letter.status,
		dateMasehi: letter.dateMasehi,
		dateHijri: letter.dateHijri,
		hijriOffset: letter.hijriOffset,
		subject: letter.subject,
		content: (letter.contentJson as Record<string, unknown>) ?? {},
		signers: activeSigners
	});

	return {
		letter,
		verificationUrl,
		files,
		qaWarnings,
		org: org ?? null,
		letterTypes: activeTypes,
		sections: activeSections,
		signers: activeSigners
	};
};

export const actions: Actions = {
	update: async ({ params, request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const [existing] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
		if (!existing) return fail(404, { error: 'Surat tidak ditemukan.' });
		if (existing.status === 'cancelled') {
			return fail(400, { error: 'Surat yang sudah dibatalkan tidak dapat diubah.' });
		}

		const formData = await request.formData();
		const parsed = updateSchema.safeParse({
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

		const parsedContent = JSON.parse(parsed.data.contentJson) as Record<string, unknown>;
		const recipientName = String(parsedContent.recipientName || '').trim() || '-';
		const [year, month] = parsed.data.dateMasehi.split('-').map(Number);
		const dateHijri = toHijriDate(parsed.data.dateMasehi, parsed.data.hijriOffset);

		let finalNumber = existing.letterNumber;
		let seqNum = existing.sequenceNumber;
		const verificationToken =
			existing.verificationToken ||
			(parsed.data.intent === 'final' ? crypto.randomBytes(16).toString('hex') : null);

		try {
			if (!(parsed.data.isManualNumber && parsed.data.manualLetterNumber) && parsed.data.intent === 'final' && !finalNumber) {
				await ensureCounterForParams({
					year,
					month,
					sectionId: parsed.data.sectionId,
					letterTypeId: parsed.data.letterTypeId
				});
			}
			await db.transaction(async (tx) => {
				if (parsed.data.isManualNumber && parsed.data.manualLetterNumber) {
					finalNumber = parsed.data.manualLetterNumber.replace(/\s+/g, '');
				} else if (parsed.data.intent === 'final' && !finalNumber) {
					const allocated = await allocateNextLetterNumber(tx, {
						year,
						month,
						sectionId: parsed.data.sectionId,
						letterTypeId: parsed.data.letterTypeId
					});
					finalNumber = allocated.formattedNumber;
					seqNum = allocated.sequenceNumber;
				}

				await assertUniqueLetterNumber(tx, finalNumber, id);

				await tx
					.update(letters)
					.set({
						letterTypeId: parsed.data.letterTypeId,
						sectionId: parsed.data.sectionId,
						letterNumber: finalNumber,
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
						verificationToken,
						updatedAt: new Date()
					})
					.where(eq(letters.id, id));

				// Perbarui agenda acara bila ada
				await tx.delete(events).where(eq(events.letterId, id));
				if (parsedContent.hasEventDetails && parsedContent.eventDate) {
					await tx.insert(events).values({
						letterId: id,
						title: String(parsedContent.eventName || parsed.data.subject),
						eventDate: String(parsedContent.eventDate),
						startTime: String(parsedContent.eventTime || ''),
						location: String(parsedContent.eventLocation || ''),
						notes: `Dari surat keluar: ${finalNumber || parsed.data.subject}`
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
				return fail(400, {
					error: `Nomor surat "${finalNumber}" sudah digunakan oleh surat lain. Silakan gunakan nomor lain atau kosongkan nomor manual.`
				});
			}
			return fail(500, { error: causeMsg || msg || 'Gagal memperbarui surat.' });
		}

		await logActivity({
			userId: locals.user.id,
			action: 'UPDATE_OUTGOING_LETTER',
			entityType: 'letters',
			entityId: id,
			summary: `Memperbarui surat keluar "${parsed.data.subject}" (${parsed.data.intent})`,
			ipAddress: locals.clientIp
		});

		return { success: 'Surat keluar berhasil diperbarui.' };
	},

	cancelNumber: async ({ params, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const [existing] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
		if (!existing) return fail(404, { error: 'Surat tidak ditemukan.' });

		await db
			.update(letters)
			.set({ status: 'cancelled', updatedAt: new Date() })
			.where(eq(letters.id, id));

		await logActivity({
			userId: locals.user.id,
			action: 'CANCEL_LETTER_NUMBER',
			entityType: 'letters',
			entityId: id,
			summary: `Membatalkan surat keluar "${existing.subject}" (No: ${existing.letterNumber || '-'}) - nomor tetap tercatat`,
			ipAddress: locals.clientIp
		});

		return { success: 'Nomor surat ditandai Dibatalkan dan tetap tercatat di arsip.' };
	},

	uploadScan: async ({ params, request, locals, url }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const [existing] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
		if (!existing || existing.direction !== 'outgoing') {
			return fail(404, { scanError: 'Surat keluar tidak ditemukan.' });
		}

		const formData = await request.formData();
		const file = formData.get('scanFile');
		const rawMode = String(formData.get('qrMode') || 'all');
		const qrMode: PdfQrStampMode =
			rawMode === 'last' || rawMode === 'none' ? rawMode : 'all';

		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { scanError: 'Pilih berkas scan terlebih dahulu.' });
		}

		let verificationToken = existing.verificationToken;
		if (!verificationToken && qrMode !== 'none') {
			verificationToken = crypto.randomBytes(16).toString('hex');
			await db
				.update(letters)
				.set({ verificationToken })
				.where(eq(letters.id, id));
		}

		const baseOrigin = (process.env.ORIGIN || url.origin).replace(/\/$/, '');
		const verificationUrl = verificationToken ? `${baseOrigin}/verifikasi/${verificationToken}` : '';

		try {
			await saveUploadedFile({
				file,
				category: 'scan',
				letterId: id,
				allowedKinds: ['pdf', 'png', 'jpg', 'webp'],
				transformBuffer: async (buffer, detectedKind) => {
					if (detectedKind === 'pdf' && qrMode !== 'none' && verificationUrl) {
						return stampQrOnPdf(buffer, verificationUrl, qrMode);
					}
					return buffer;
				}
			});
		} catch (err) {
			return fail(400, {
				scanError: err instanceof Error ? err.message : 'Gagal mengunggah scan.'
			});
		}

		const qrSummaryNote =
			qrMode === 'none' ? 'tanpa QR' : qrMode === 'last' ? 'QR halaman terakhir (PDF)' : 'QR setiap halaman (PDF)';

		await logActivity({
			userId: locals.user.id,
			action: 'UPLOAD_OUTGOING_SCAN',
			entityType: 'letters',
			entityId: id,
			summary: `Mengunggah scan final bertanda tangan untuk surat keluar #${id} (${qrSummaryNote})`,
			ipAddress: locals.clientIp
		});

		return { scanSuccess: 'Scan versi final bertanda tangan berhasil diunggah.' };
	},

	deleteScan: async ({ params, request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const id = Number(params.id);
		const formData = await request.formData();
		const fileId = Number(formData.get('fileId'));

		if (!Number.isInteger(fileId) || fileId <= 0) {
			return fail(400, { scanError: 'ID berkas tidak valid.' });
		}

		const [fileRecord] = await db
			.select()
			.from(letterFiles)
			.where(and(eq(letterFiles.id, fileId), eq(letterFiles.letterId, id)))
			.limit(1);

		if (!fileRecord) {
			return fail(404, { scanError: 'Berkas tidak ditemukan.' });
		}

		try {
			await fs.unlink(resolveSafeUploadPath(fileRecord.storedName));
		} catch {
			// Abaikan jika berkas fisik sudah tidak ada di disk
		}

		await db.delete(letterFiles).where(eq(letterFiles.id, fileId));

		await logActivity({
			userId: locals.user.id,
			action: 'DELETE_OUTGOING_SCAN',
			entityType: 'letters',
			entityId: id,
			summary: `Menghapus berkas "${fileRecord.originalName}" pada surat keluar #${id}`,
			ipAddress: locals.clientIp
		});

		return { scanSuccess: `Berkas "${fileRecord.originalName}" berhasil dihapus.` };
	}
};
