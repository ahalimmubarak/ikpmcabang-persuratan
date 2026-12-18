import { redirect } from '@sveltejs/kit';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { incomingLetterTracking, letters } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const statusFilter = url.searchParams.get('status') || '';
	const conditions = [eq(letters.direction, 'incoming')];
	if (statusFilter) conditions.push(eq(letters.status, statusFilter));

	const list = await db
		.select({
			id: letters.id,
			letterNumber: letters.letterNumber,
			dateMasehi: letters.dateMasehi,
			subject: letters.subject,
			party: letters.party,
			status: letters.status,
			agendaNumber: incomingLetterTracking.agendaNumber,
			reportedAt: incomingLetterTracking.reportedAt,
			chairmanNotes: incomingLetterTracking.chairmanNotes
		})
		.from(letters)
		.leftJoin(incomingLetterTracking, eq(letters.id, incomingLetterTracking.letterId))
		.where(and(...conditions))
		.orderBy(desc(letters.dateMasehi), desc(letters.id));

	return {
		letters: list,
		statusFilter
	};
};
