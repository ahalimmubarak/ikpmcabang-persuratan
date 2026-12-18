import path from 'node:path';
import { createRequire } from 'node:module';
import { error } from '@sveltejs/kit';
import { buildLetterReport } from '#lib/server/reports.js';
import { logActivity } from '#lib/server/audit.js';
import type { RequestHandler } from './$types.js';

const require = createRequire(import.meta.url);
const PdfPrinter = require('pdfmake/js/Printer.js').default;

export const GET: RequestHandler = async ({ url, locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const year = Number(url.searchParams.get('year')) || new Date().getFullYear();
	const monthParam = url.searchParams.get('month');
	const month = monthParam ? Number(monthParam) : null;

	const report = await buildLetterReport({ year, month });
	const fontsDir = path.resolve(process.cwd(), 'fonts', 'Tinos');
	const printer = new PdfPrinter({
		Tinos: {
			normal: path.join(fontsDir, 'Tinos-Regular.ttf'),
			bold: path.join(fontsDir, 'Tinos-Bold.ttf'),
			italics: path.join(fontsDir, 'Tinos-Italic.ttf'),
			bolditalics: path.join(fontsDir, 'Tinos-BoldItalic.ttf')
		}
	});

	const tableBody = [
		[
			{ text: 'Kategori / Jenis Surat', bold: true },
			{ text: 'Masuk', bold: true, alignment: 'right' },
			{ text: 'Keluar', bold: true, alignment: 'right' },
			{ text: 'Batal', bold: true, alignment: 'right' },
			{ text: 'Total', bold: true, alignment: 'right' }
		],
		...report.rows.map((r) => [
			r.category,
			{ text: String(r.incomingCount), alignment: 'right' },
			{ text: String(r.outgoingCount), alignment: 'right' },
			{ text: String(r.cancelledCount), alignment: 'right' },
			{ text: String(r.total), alignment: 'right' }
		]),
		[
			{ text: 'TOTAL', bold: true },
			{ text: String(report.totals.incomingCount), bold: true, alignment: 'right' },
			{ text: String(report.totals.outgoingCount), bold: true, alignment: 'right' },
			{ text: String(report.totals.cancelledCount), bold: true, alignment: 'right' },
			{ text: String(report.totals.total), bold: true, alignment: 'right' }
		]
	];

	const docDef = {
		pageSize: 'A4',
		pageMargins: [40, 40, 40, 40],
		defaultStyle: { font: 'Tinos', fontSize: 11, color: '#000000' },
		content: [
			{
				text: `LAPORAN REKAP PERSURATAN (${month ? `Bulan ${month} / ` : ''}Tahun ${year})`,
				bold: true,
				fontSize: 14,
				margin: [0, 0, 0, 14]
			},
			{
				table: {
					headerRows: 1,
					widths: ['*', 60, 60, 60, 60],
					body: tableBody
				}
			}
		]
	};

	const pdfDoc = await printer.createPdfKitDocument(docDef);
	const buf = await new Promise<Buffer>((resolve, reject) => {
		const chunks: Buffer[] = [];
		pdfDoc.on('data', (c: Buffer) => chunks.push(c));
		pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
		pdfDoc.on('error', reject);
		pdfDoc.end();
	});

	await logActivity({
		userId: locals.user.id,
		action: 'EXPORT_REPORT_PDF',
		entityType: 'report',
		summary: `Mengekspor laporan PDF periode ${month ? `${month}/${year}` : year}`,
		ipAddress: locals.clientIp
	});

	return new Response(new Uint8Array(buf), {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': `inline; filename="rekap-surat-${year}${month ? `-${month}` : ''}.pdf"`
		}
	});
};
