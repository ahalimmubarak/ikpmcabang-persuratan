import { redirect } from '@sveltejs/kit';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { letters, letterTypes } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const statusFilter = url.searchParams.get('status') || '';
	const typeFilter = Number(url.searchParams.get('type') || 0);

	const conditions = [eq(letters.direction, 'outgoing')];
	if (statusFilter) conditions.push(eq(letters.status, statusFilter));
	if (typeFilter > 0) conditions.push(eq(letters.letterTypeId, typeFilter));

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
		.where(and(...conditions))
		.orderBy(desc(letters.dateMasehi), desc(letters.id));

	const types = await db.select().from(letterTypes);

	return {
		letters: list,
		types,
		statusFilter,
		typeFilter
	};
};
