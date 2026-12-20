import { redirect } from '@sveltejs/kit';
import { and, count, desc, eq, like, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { letters, letterTypes } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const statusFilter = url.searchParams.get('status') || '';
	const typeFilter = Number(url.searchParams.get('type') || 0);
	const q = (url.searchParams.get('q') || '').trim();
	const perPage = 25;
	const rawPage = Number(url.searchParams.get('page') || 1);
	const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

	const conditions = [eq(letters.direction, 'outgoing')];
	if (statusFilter) conditions.push(eq(letters.status, statusFilter));
	if (typeFilter > 0) conditions.push(eq(letters.letterTypeId, typeFilter));
	if (q) {
		const kw = `%${q}%`;
		conditions.push(
			or(like(letters.letterNumber, kw), like(letters.subject, kw), like(letters.party, kw), like(letters.tags, kw))!
		);
	}

	const whereClause = and(...conditions);
	const [{ total }] = await db.select({ total: count() }).from(letters).where(whereClause);
	const totalItems = Number(total || 0);
	const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
	const safePage = Math.min(currentPage, totalPages);

	const list = await db
		.select({
			id: letters.id,
			letterNumber: letters.letterNumber,
			dateMasehi: letters.dateMasehi,
			subject: letters.subject,
			party: letters.party,
			status: letters.status,
			paperSize: letters.paperSize,
			typeName: letterTypes.name,
			typeCode: letterTypes.code
		})
		.from(letters)
		.leftJoin(letterTypes, eq(letters.letterTypeId, letterTypes.id))
		.where(whereClause)
		.orderBy(desc(letters.dateMasehi), desc(letters.id))
		.limit(perPage)
		.offset((safePage - 1) * perPage);

	const types = await db.select().from(letterTypes);

	return {
		letters: list,
		types,
		statusFilter,
		typeFilter,
		q,
		pagination: { currentPage: safePage, totalPages, totalItems, perPage }
	};
};
