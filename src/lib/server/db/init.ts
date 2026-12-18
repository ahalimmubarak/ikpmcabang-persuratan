import { pool } from './index.js';
import { runMigrations } from './migrate.js';
import { runSeed } from './seed.js';

async function main() {
	const maxRetries = 15;
	for (let attempt = 1; attempt <= maxRetries; attempt++) {
		try {
			await pool.query('SELECT 1');
			break;
		} catch (err) {
			if (attempt === maxRetries) {
				throw err;
			}
			console.log(`[Init] Menunggu MySQL siap (percobaan ${attempt}/${maxRetries})...`);
			await new Promise((r) => setTimeout(r, 2000));
		}
	}

	await runMigrations();
	await runSeed();
	await pool.end();
}

main()
	.then(() => {
		console.log('[Init] Inisialisasi database selesai.');
		process.exit(0);
	})
	.catch(async (err) => {
		console.error('[Init] Gagal inisialisasi database:', err);
		try {
			await pool.end();
		} catch {
			// abaikan
		}
		process.exit(1);
	});
