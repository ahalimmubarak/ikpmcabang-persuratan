import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db, pool } from './index.js';
import path from 'node:path';

export async function runMigrations() {
	const migrationsFolder = path.resolve(process.cwd(), 'drizzle');
	console.log('[DB] Menjalankan migrasi dari:', migrationsFolder);
	await migrate(db, { migrationsFolder });
	console.log('[DB] Migrasi selesai.');
}

// Bisa dijalankan langsung lewat CLI (`tsx src/lib/server/db/migrate.ts`)
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('migrate.ts') || process.argv[1]?.endsWith('migrate.js')) {
	runMigrations()
		.then(async () => {
			await pool.end();
			process.exit(0);
		})
		.catch(async (err) => {
			console.error('[DB] Gagal menjalankan migrasi:', err);
			await pool.end();
			process.exit(1);
		});
}
