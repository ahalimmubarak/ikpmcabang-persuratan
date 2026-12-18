import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { letters, organizationSettings, signers } from '#lib/server/db/schema.js';
import { generateOutgoingLetterDocx } from '#lib/server/export/docx.js';
import { logActivity } from '#lib/server/audit.js';
import type { OutgoingContent } from '#lib/components/LetterPreview.svelte';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ params, locals, url }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) throw error(400, 'ID tidak valid.');

	const [letter] = await db.select().from(letters).where(eq(letters.id, id)).limit(1);
	if (!letter || letter.direction !== 'outgoing') throw error(404, 'Surat keluar tidak ditemukan.');

	const [org] = await db.select().from(organizationSettings).limit(1);
	const signerList = await db.select().from(signers);

	const baseOrigin = (process.env.ORIGIN || url.origin).replace(/\/$/, '');
	const verificationUrl = letter.verificationToken
		? `${baseOrigin}/verifikasi/${letter.verificationToken}`
		: '';

	const docxBuffer = await generateOutgoingLetterDocx({
		org: org ?? null,
		signers: signerList,
		letterNumber: letter.letterNumber,
		dateMasehi: letter.dateMasehi,
		hijriOffset: letter.hijriOffset,
		attachment: letter.attachment,
		subject: letter.subject,
		paperSize: letter.paperSize === 'F4' ? 'F4' : 'A4',
		verificationUrl,
		content: (letter.contentJson as OutgoingContent) ?? ({} as OutgoingContent)
	});

	await logActivity({
		userId: locals.user.id,
		action: 'EXPORT_DOCX',
		entityType: 'letters',
		entityId: id,
		summary: `Mengekspor Word (.docx) surat "${letter.subject}" (${letter.letterNumber || 'Draf'})`,
		ipAddress: locals.clientIp
	});

	const safeName = (letter.letterNumber || `surat-${id}`).replace(/[^a-zA-Z0-9_-]/g, '_');
	return new Response(new Uint8Array(docxBuffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			'Content-Disposition': `attachment; filename="${safeName}.docx"`
		}
	});
};
