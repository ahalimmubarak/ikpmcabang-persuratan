import fs from 'node:fs';
import path from 'node:path';

// Muat file .env lokal jika variabel belum disuntikkan oleh Docker/Coolify
const envPath = path.resolve(process.cwd(), '.env');
if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
	try {
		process.loadEnvFile(envPath);
	} catch {
		// Abaikan jika runtime tidak mendukung loadEnvFile
	}
}
