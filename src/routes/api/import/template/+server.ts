import { error } from '@sveltejs/kit';
import ExcelJS from 'exceljs';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const wb = new ExcelJS.Workbook();
	const ws = wb.addWorksheet('Template Impor Surat');

	const headers = [
		'Arah (masuk/keluar)',
		'Nomor Surat',
		'Tanggal (YYYY-MM-DD)',
		'Perihal',
		'Pengirim/Tujuan',
		'Lampiran',
		'Status (final/received/completed)',
		'Tag'
	];
	ws.addRow(headers).font = { bold: true };
	ws.addRow([
		'keluar',
		'15/IKPM-Jambi/B-e/XII/2025',
		'2025-12-10',
		'Pemberitahuan Rapat Tahunan',
		'Seluruh Pengurus Cabang',
		'-',
		'final',
		'rapat, arsip-lama'
	]);
	ws.addRow([
		'masuk',
		'008/PAN-HUT/XI/2025',
		'2025-11-20',
		'Undangan Silaturahmi Daerah',
		'Panitia Silaturahmi',
		'1 berkas',
		'completed',
		'undangan'
	]);

	ws.columns.forEach((col) => {
		col.width = 26;
	});

	const buf = await wb.xlsx.writeBuffer();
	return new Response(new Uint8Array(buf as ArrayBuffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition': 'attachment; filename="template-impor-buku-agenda.xlsx"'
		}
	});
};
