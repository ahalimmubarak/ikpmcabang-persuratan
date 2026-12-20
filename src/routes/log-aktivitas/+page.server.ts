import { redirect } from '@sveltejs/kit';
import { and, count, desc, eq, like } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { activityLogs } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const actionFilter = url.searchParams.get('action') || '';
	const q = url.searchParams.get('q')?.trim() || '';
	const perPage = 25;
	const rawPage = Number(url.searchParams.get('page') || 1);
	const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

	const conditions = [];
	if (actionFilter) conditions.push(eq(activityLogs.action, actionFilter));
	if (q) conditions.push(like(activityLogs.summary, `%${q}%`));

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
	const [{ total }] = await db.select({ total: count() }).from(activityLogs).where(whereClause);
	const totalItems = Number(total || 0);
	const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
	const safePage = Math.min(currentPage, totalPages);

	const logs = await db
		.select()
		.from(activityLogs)
		.where(whereClause)
		.orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
		.limit(perPage)
		.offset((safePage - 1) * perPage);

	return {
		logs,
		actionFilter,
		q,
		pagination: { currentPage: safePage, totalPages, totalItems, perPage }
	};
};
