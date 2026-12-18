import { json } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async () => {
	try {
		await db.execute(sql`SELECT 1`);
		return json({
			status: 'ok',
			database: 'connected',
			timestamp: new Date().toISOString()
		});
	} catch (err) {
		console.error('[Health] Koneksi database gagal:', err);
		return json(
			{
				status: 'error',
				database: 'disconnected'
			},
			{ status: 503 }
		);
	}
};
