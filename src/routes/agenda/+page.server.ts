import { fail, redirect } from '@sveltejs/kit';
import { asc, desc, eq, gte, lte, and } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import { events, letters } from '#lib/server/db/schema.js';
import { logActivity } from '#lib/server/audit.js';
import { todayIsoJakarta } from '#lib/utils/date.js';
import type { Actions, PageServerLoad } from './$types.js';

const eventSchema = z.object({
	title: z.string().trim().min(2, 'Nama kegiatan wajib diisi'),
	eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid'),
	startTime: z.string().trim().default(''),
	location: z.string().trim().default(''),
	notes: z.string().trim().default('')
});

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const monthParam = url.searchParams.get('month') || todayIsoJakarta().slice(0, 7);
	const [yearNum, monthNum] = monthParam.split('-').map(Number);

	const monthStart = `${monthParam}-01`;
	const monthEnd = `${monthParam}-31`;

	const agendaLetters = await db
		.select({
			id: letters.id,
			direction: letters.direction,
			letterNumber: letters.letterNumber,
			dateMasehi: letters.dateMasehi,
			subject: letters.subject,
			party: letters.party,
			status: letters.status
		})
		.from(letters)
		.where(and(gte(letters.dateMasehi, monthStart), lte(letters.dateMasehi, monthEnd)))
		.orderBy(asc(letters.dateMasehi), asc(letters.id));

	const monthEvents = await db
		.select()
		.from(events)
		.where(and(gte(events.eventDate, monthStart), lte(events.eventDate, monthEnd)))
		.orderBy(asc(events.eventDate));

	const upcomingEvents = await db
		.select()
		.from(events)
		.orderBy(desc(events.eventDate))
		.limit(20);

	return {
		monthParam,
		yearNum,
		monthNum,
		agendaLetters,
		monthEvents,
		upcomingEvents
	};
};

export const actions: Actions = {
	addEvent: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const parsed = eventSchema.safeParse({
			title: formData.get('title'),
			eventDate: formData.get('eventDate'),
			startTime: formData.get('startTime') || '',
			location: formData.get('location') || '',
			notes: formData.get('notes') || ''
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message || 'Data agenda tidak valid.' });
		}

		await db.insert(events).values(parsed.data);

		await logActivity({
			userId: locals.user.id,
			action: 'CREATE_EVENT',
			entityType: 'events',
			summary: `Menambah agenda kegiatan "${parsed.data.title}" (${parsed.data.eventDate})`,
			ipAddress: locals.clientIp
		});

		return { success: 'Agenda kegiatan berhasil ditambahkan.' };
	}
};
