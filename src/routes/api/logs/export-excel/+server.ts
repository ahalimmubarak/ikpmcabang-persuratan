import { error } from '@sveltejs/kit';
import { desc } from 'drizzle-orm';
import ExcelJS from 'exceljs';
import { db } from '#lib/server/db/index.js';
import { activityLogs } from '#lib/server/db/schema.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const logs = await db
		.select()
		.from(activityLogs)
		.orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
		.limit(2000);

	const wb = new ExcelJS.Workbook();
	const ws = wb.addWorksheet('Log Aktivitas');
	ws.addRow(['Waktu (WIB)', 'Aksi', 'Objek', 'ID', 'Ringkasan', 'IP']).font = { bold: true };

	for (const l of logs) {
		ws.addRow([
			new Date(l.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
			l.action,
			l.entityType,
			l.entityId,
			l.summary,
			l.ipAddress
		]);
	}

	ws.columns.forEach((c) => {
		c.width = 25;
	});

	const buf = await wb.xlsx.writeBuffer();
	return new Response(new Uint8Array(buf as ArrayBuffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition': 'attachment; filename="log-aktivitas.xlsx"'
		}
	});
};
