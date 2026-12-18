import { error } from '@sveltejs/kit';
import ExcelJS from 'exceljs';
import { buildLetterReport } from '#lib/server/reports.js';
import { logActivity } from '#lib/server/audit.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ url, locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const year = Number(url.searchParams.get('year')) || new Date().getFullYear();
	const monthParam = url.searchParams.get('month');
	const month = monthParam ? Number(monthParam) : null;

	const report = await buildLetterReport({ year, month });

	const workbook = new ExcelJS.Workbook();
	const sheet = workbook.addWorksheet('Rekap Persuratan');

	sheet.addRow([`Rekap Persuratan Periode ${month ? `${month}/${year}` : year}`]).font = {
		bold: true,
		size: 13
	};
	sheet.addRow([]);
	const header = sheet.addRow([
		'Kategori / Jenis Surat',
		'Surat Masuk',
		'Surat Keluar (Aktif)',
		'Dibatalkan',
		'Total'
	]);
	header.font = { bold: true };

	for (const r of report.rows) {
		sheet.addRow([r.category, r.incomingCount, r.outgoingCount, r.cancelledCount, r.total]);
	}
	const totalRow = sheet.addRow([
		'TOTAL',
		report.totals.incomingCount,
		report.totals.outgoingCount,
		report.totals.cancelledCount,
		report.totals.total
	]);
	totalRow.font = { bold: true };

	sheet.columns.forEach((col) => {
		col.width = 24;
	});

	const buffer = await workbook.xlsx.writeBuffer();

	await logActivity({
		userId: locals.user.id,
		action: 'EXPORT_REPORT_EXCEL',
		entityType: 'report',
		summary: `Mengekspor laporan Excel periode ${month ? `${month}/${year}` : year}`,
		ipAddress: locals.clientIp
	});

	return new Response(new Uint8Array(buffer as ArrayBuffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition': `attachment; filename="rekap-surat-${year}${month ? `-${month}` : ''}.xlsx"`
		}
	});
};
