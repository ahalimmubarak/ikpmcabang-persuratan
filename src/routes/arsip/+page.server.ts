import { redirect } from '@sveltejs/kit';
import { and, count, desc, eq, gte, inArray, like, lte, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { letterFiles, letters, letterTypes } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const q = url.searchParams.get('q')?.trim() || '';
	const direction = url.searchParams.get('direction') || '';
	const status = url.searchParams.get('status') || '';
	const typeId = Number(url.searchParams.get('type') || 0);
	const dateFrom = url.searchParams.get('from') || '';
	const dateTo = url.searchParams.get('to') || '';
	const tag = url.searchParams.get('tag')?.trim() || '';
	const perPage = 25;
	const rawPage = Number(url.searchParams.get('page') || 1);
	const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

	const conditions = [];
	if (direction === 'incoming' || direction === 'outgoing') {
		conditions.push(eq(letters.direction, direction));
	}
	if (status) conditions.push(eq(letters.status, status));
	if (typeId > 0) conditions.push(eq(letters.letterTypeId, typeId));
	if (dateFrom) conditions.push(gte(letters.dateMasehi, dateFrom));
	if (dateTo) conditions.push(lte(letters.dateMasehi, dateTo));
	if (tag) conditions.push(like(letters.tags, `%${tag}%`));
	if (q) {
		conditions.push(
			or(
				like(letters.letterNumber, `%${q}%`),
				like(letters.subject, `%${q}%`),
				like(letters.party, `%${q}%`),
				like(letters.tags, `%${q}%`)
			)
		);
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
	const [{ total }] = await db.select({ total: count() }).from(letters).where(whereClause);
	const totalItems = Number(total || 0);
	const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
	const safePage = Math.min(currentPage, totalPages);

	const rows = await db
		.select({
			id: letters.id,
			direction: letters.direction,
			letterNumber: letters.letterNumber,
			dateMasehi: letters.dateMasehi,
			subject: letters.subject,
			party: letters.party,
			status: letters.status,
			tags: letters.tags,
			typeName: letterTypes.name
		})
		.from(letters)
		.leftJoin(letterTypes, eq(letters.letterTypeId, letterTypes.id))
		.where(whereClause)
		.orderBy(desc(letters.dateMasehi), desc(letters.id))
		.limit(perPage)
		.offset((safePage - 1) * perPage);

	const letterIds = rows.map((r) => r.id);
	const filesMap: Record<number, Array<{ id: number; originalName: string; mimeType: string }>> = {};

	if (letterIds.length > 0) {
		const files = await db
			.select({
				id: letterFiles.id,
				letterId: letterFiles.letterId,
				originalName: letterFiles.originalName,
				mimeType: letterFiles.mimeType
			})
			.from(letterFiles)
			.where(inArray(letterFiles.letterId, letterIds));

		for (const f of files) {
			if (f.letterId) {
				filesMap[f.letterId] ??= [];
				filesMap[f.letterId].push({ id: f.id, originalName: f.originalName, mimeType: f.mimeType });
			}
		}
	}

	const types = await db.select().from(letterTypes);

	return {
		items: rows,
		filesMap,
		types,
		pagination: { currentPage: safePage, totalPages, totalItems, perPage },
		filters: { q, direction, status, typeId, dateFrom, dateTo, tag }
	};
};
