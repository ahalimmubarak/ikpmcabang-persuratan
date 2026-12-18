import { redirect } from '@sveltejs/kit';
import { and, desc, eq, like } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { activityLogs } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const actionFilter = url.searchParams.get('action') || '';
	const q = url.searchParams.get('q')?.trim() || '';

	const conditions = [];
	if (actionFilter) conditions.push(eq(activityLogs.action, actionFilter));
	if (q) conditions.push(like(activityLogs.summary, `%${q}%`));

	const logs = await db
		.select()
		.from(activityLogs)
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
		.limit(250);

	return {
		logs,
		actionFilter,
		q
	};
};
