import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { organizationSettings } from '#lib/server/db/schema.js';
import { getUploadDir } from '#lib/server/storage.js';
import { logActivity } from '#lib/server/audit.js';
import type { RequestHandler } from './$types.js';

const require = createRequire(import.meta.url);
const archiver = require('archiver') as (
	format: 'zip',
	options?: { zlib?: { level?: number } }
) => import('archiver').Archiver;
const execFileAsync = promisify(execFile);

function parseDbUrl(urlStr: string) {
	const u = new URL(urlStr);
	return {
		host: u.hostname,
		port: u.port || '3306',
		user: decodeURIComponent(u.username),
		password: decodeURIComponent(u.password),
		database: u.pathname.replace(/^\//, '')
	};
}

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const dbUrl = process.env.DATABASE_URL;
	if (!dbUrl) throw error(500, 'DATABASE_URL belum diatur.');
	const cfg = parseDbUrl(dbUrl);

	let sqlDump = '';
	try {
		const { stdout } = await execFileAsync(
			'mysqldump',
			[
				`-h${cfg.host}`,
				`-P${cfg.port}`,
				`-u${cfg.user}`,
				'--single-transaction',
				'--default-character-set=utf8mb4',
				cfg.database
			],
			{
				env: { ...process.env, MYSQL_PWD: cfg.password },
				maxBuffer: 100 * 1024 * 1024
			}
		);
		sqlDump = stdout;
	} catch (err) {
		throw error(
			500,
			`Gagal menjalankan mysqldump: ${err instanceof Error ? err.message : 'Pastikan mariadb-client terpasang'}`
		);
	}

	const archive = archiver('zip', { zlib: { level: 6 } });
	const chunks: Buffer[] = [];

	const zipBuffer = await new Promise<Buffer>((resolve, reject) => {
		archive.on('data', (chunk: Buffer) => chunks.push(chunk));
		archive.on('end', () => resolve(Buffer.concat(chunks)));
		archive.on('error', reject);

		archive.append(sqlDump, { name: 'database.sql' });

		const uploadDir = getUploadDir();
		fs.access(uploadDir)
			.then(() => {
				archive.directory(uploadDir, 'uploads');
				archive.finalize();
			})
			.catch(() => {
				archive.finalize();
			});
	});

	const [org] = await db.select({ id: organizationSettings.id }).from(organizationSettings).limit(1);
	if (org) {
		await db
			.update(organizationSettings)
			.set({ lastBackupAt: new Date() })
			.where(eq(organizationSettings.id, org.id));
	}

	await logActivity({
		userId: locals.user.id,
		action: 'BACKUP_DOWNLOAD',
		entityType: 'system',
		summary: 'Mengunduh backup lengkap (mysqldump + folder uploads)',
		ipAddress: locals.clientIp
	});

	const stamp = new Date().toISOString().slice(0, 10);
	return new Response(new Uint8Array(zipBuffer), {
		headers: {
			'Content-Type': 'application/zip',
			'Content-Disposition': `attachment; filename="backup-persuratan-${stamp}.zip"`
		}
	});
};
