import '../env.js';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema.js';

const DATABASE_URL = process.env.DATABASE_URL || 'mysql://ikpm_user:ikpm_password@localhost:3306/ikpm_surat';

// Gunakan connection pool agar efisien dan aman untuk permintaan paralel
const globalForDb = globalThis as unknown as {
	mysqlPool?: mysql.Pool;
};

export const pool =
	globalForDb.mysqlPool ??
	mysql.createPool({
		uri: DATABASE_URL,
		waitForConnections: true,
		connectionLimit: 10,
		queueLimit: 0,
		charset: 'utf8mb4',
		timezone: '+07:00',
		allowPublicKeyRetrieval: true
	});

if (process.env.NODE_ENV !== 'production') {
	globalForDb.mysqlPool = pool;
}

export const db = drizzle(pool, { schema, mode: 'default' });
