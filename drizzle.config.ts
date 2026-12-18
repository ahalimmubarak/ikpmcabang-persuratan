import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'mysql',
	dbCredentials: {
		url: process.env.DATABASE_URL || 'mysql://ikpm_user:ikpm_password@localhost:3306/ikpm_surat'
	}
});
