import { fail, redirect } from '@sveltejs/kit';
import ExcelJS from 'exceljs';
import { db } from '#lib/server/db/index.js';
import { incomingLetterTracking, letters } from '#lib/server/db/schema.js';
import { logActivity } from '#lib/server/audit.js';
import { toHijriDate } from '#lib/utils/date.js';
import type { Actions, PageServerLoad } from './$types.js';

export interface ImportPreviewRow {
	rowNum: number;
	direction: 'incoming' | 'outgoing';
	letterNumber: string;
	dateMasehi: string;
	subject: string;
	party: string;
	attachment: string;
	status: string;
	tags: string;
	error: string;
}

function normalizeDateCell(val: unknown): string {
	if (val instanceof Date) {
		return val.toISOString().slice(0, 10);
	}
	const s = String(val ?? '').trim();
	if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
	return '';
}

function parseCsvLines(text: string): string[][] {
	return text
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean)
		.map((line) => line.split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, '')));
}

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');
	return {};
};

export const actions: Actions = {
	preview: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();
		const file = formData.get('importFile');

		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { error: 'Pilih file Excel (.xlsx) atau CSV terlebih dahulu.' });
		}

		const rows: ImportPreviewRow[] = [];
		const ext = file.name.toLowerCase();

		try {
			const rawRows: unknown[][] = [];

			if (ext.endsWith('.csv')) {
				const text = Buffer.from(await file.arrayBuffer()).toString('utf8');
				const parsed = parseCsvLines(text);
				parsed.slice(1).forEach((r) => rawRows.push(r));
			} else {
				const wb = new ExcelJS.Workbook();
				await wb.xlsx.load(await file.arrayBuffer());
				const ws = wb.worksheets[0];
				if (!ws) return fail(400, { error: 'Sheet Excel kosong.' });
				ws.eachRow((row, rowNumber) => {
					if (rowNumber === 1) return; // header
					rawRows.push((row.values as unknown[]).slice(1));
				});
			}

			rawRows.forEach((cols, idx) => {
				const dirRaw = String(cols[0] ?? '').trim().toLowerCase();
				const direction: 'incoming' | 'outgoing' =
					dirRaw === 'masuk' || dirRaw === 'incoming' ? 'incoming' : 'outgoing';
				const letterNumber = String(cols[1] ?? '').trim();
				const dateMasehi = normalizeDateCell(cols[2]);
				const subject = String(cols[3] ?? '').trim();
				const party = String(cols[4] ?? '').trim();
				const attachment = String(cols[5] ?? '-').trim() || '-';
				const statusRaw = String(cols[6] ?? '').trim().toLowerCase();
				const status =
					statusRaw || (direction === 'incoming' ? 'completed' : 'final');
				const tags = String(cols[7] ?? '').trim();

				let err = '';
				if (!['masuk', 'keluar', 'incoming', 'outgoing'].includes(dirRaw)) {
					err = 'Kolom Arah harus "masuk" atau "keluar".';
				} else if (!dateMasehi) {
					err = 'Format tanggal harus YYYY-MM-DD.';
				} else if (!subject) {
					err = 'Perihal wajib diisi.';
				} else if (!party) {
					err = 'Pengirim/Tujuan wajib diisi.';
				}

				rows.push({
					rowNum: idx + 2,
					direction,
					letterNumber,
					dateMasehi,
					subject,
					party,
					attachment,
					status,
					tags,
					error: err
				});
			});
		} catch (err) {
			return fail(400, {
				error: `Gagal membaca berkas: ${err instanceof Error ? err.message : 'Format tidak valid'}`
			});
		}

		return { previewRows: rows };
	},

	commit: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();
		const payload = String(formData.get('rowsJson') || '[]');

		let rows: ImportPreviewRow[] = [];
		try {
			rows = JSON.parse(payload);
		} catch {
			return fail(400, { error: 'Data pratinjau tidak valid.' });
		}

		const validRows = rows.filter((r) => !r.error);
		if (validRows.length === 0) {
			return fail(400, { error: 'Tidak ada baris valid untuk disimpan.' });
		}

		let insertedCount = 0;
		let skippedCount = 0;

		for (const r of validRows) {
			const year = Number(r.dateMasehi.split('-')[0]) || new Date().getFullYear();
			try {
				await db.transaction(async (tx) => {
					const [ins] = await tx
						.insert(letters)
						.values({
							direction: r.direction,
							letterNumber: r.letterNumber || null,
							year,
							dateMasehi: r.dateMasehi,
							dateHijri: toHijriDate(r.dateMasehi, 0),
							hijriOffset: 0,
							subject: r.subject,
							attachment: r.attachment,
							party: r.party,
							contentJson: { imported: true },
							paperSize: 'A4',
							status: r.status,
							tags: r.tags,
							isManualNumber: true
						})
						.$returningId();

					if (r.direction === 'incoming') {
						await tx.insert(incomingLetterTracking).values({
							letterId: ins.id,
							agendaNumber: `AG-IMP-${year}-${ins.id}`,
							chairmanNotes: 'Hasil impor data lama'
						});
					}
				});
				insertedCount += 1;
			} catch {
				// Lewati jika nomor surat duplikat
				skippedCount += 1;
			}
		}

		await logActivity({
			userId: locals.user.id,
			action: 'IMPORT_LETTERS',
			entityType: 'letters',
			summary: `Mengimpor ${insertedCount} surat dari Excel/CSV (${skippedCount} dilewati karena duplikat)`,
			ipAddress: locals.clientIp
		});

		return {
			success: `Impor selesai: ${insertedCount} surat berhasil disimpan, ${skippedCount} dilewati (duplikat).`
		};
	}
};
