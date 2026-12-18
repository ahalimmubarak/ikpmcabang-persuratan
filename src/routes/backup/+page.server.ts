import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fail, redirect } from '@sveltejs/kit';
import AdmZip from 'adm-zip';
import { db } from '#lib/server/db/index.js';
import { organizationSettings } from '#lib/server/db/schema.js';
import { getUploadDir, resolveSafeUploadPath } from '#lib/server/storage.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const execFileAsync = promisify(execFile);

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');

	const [org] = await db
		.select({ lastBackupAt: organizationSettings.lastBackupAt })
		.from(organizationSettings)
		.limit(1);

	let isOverdue = false;
	if (!org?.lastBackupAt) {
		isOverdue = true;
	} else {
		const diffDays = (Date.now() - new Date(org.lastBackupAt).getTime()) / (1000 * 60 * 60 * 24);
		if (diffDays > 7) isOverdue = true;
	}

	return {
		lastBackupAt: org?.lastBackupAt ?? null,
		isOverdue
	};
};

export const actions: Actions = {
	restore: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const confirmText = String(formData.get('confirmText') || '').trim();
		const confirmCheck = formData.get('confirmCheck') === 'on';
		const zipFile = formData.get('backupZip');

		if (!confirmCheck || confirmText !== 'RESTORE') {
			return fail(400, {
				error: 'Konfirmasi berlapis gagal. Centang persetujuan dan ketik "RESTORE" persis.'
			});
		}

		if (!(zipFile instanceof File) || zipFile.size === 0) {
			return fail(400, { error: 'Pilih berkas backup (.zip) terlebih dahulu.' });
		}

		const dbUrl = process.env.DATABASE_URL;
		if (!dbUrl) return fail(500, { error: 'DATABASE_URL tidak tersedia.' });
		const u = new URL(dbUrl);

		try {
			const buf = Buffer.from(await zipFile.arrayBuffer());
			const zip = new AdmZip(buf);
			const entries = zip.getEntries();

			const sqlEntry = entries.find((e) => e.entryName === 'database.sql');
			if (!sqlEntry) {
				return fail(400, { error: 'Berkas backup tidak valid: database.sql tidak ditemukan.' });
			}

			// 1. Restore database.sql lewat mysql CLI
			const sqlText = sqlEntry.getData().toString('utf8');
			const tmpSql = path.join(getUploadDir(), `_restore_${Date.now()}.sql`);
			await fs.mkdir(getUploadDir(), { recursive: true });
			await fs.writeFile(tmpSql, sqlText, 'utf8');

			try {
				await execFileAsync(
					'sh',
					[
						'-c',
						`mysql -h"${u.hostname}" -P"${u.port || '3306'}" -u"${decodeURIComponent(u.username)}" "${u.pathname.replace(/^\//, '')}" < "${tmpSql}"`
					],
					{
						env: { ...process.env, MYSQL_PWD: decodeURIComponent(u.password) },
						maxBuffer: 50 * 1024 * 1024
					}
				);
			} finally {
				await fs.unlink(tmpSql).catch(() => {});
			}

			// 2. Restore berkas uploads dengan validasi anti path traversal
			for (const entry of entries) {
				if (!entry.isDirectory && entry.entryName.startsWith('uploads/')) {
					const relName = path.basename(entry.entryName);
					if (!relName) continue;
					const dest = resolveSafeUploadPath(relName);
					await fs.writeFile(dest, entry.getData());
				}
			}

			await logActivity({
				userId: locals.user.id,
				action: 'RESTORE_BACKUP',
				entityType: 'system',
				summary: `Melakukan restore database dan berkas dari "${zipFile.name}"`,
				ipAddress: locals.clientIp
			});

			return { success: 'Restore database dan berkas upload berhasil diselesaikan.' };
		} catch (err) {
			return fail(500, {
				error: `Gagal melakukan restore: ${err instanceof Error ? err.message : 'Error'}`
			});
		}
	}
};
