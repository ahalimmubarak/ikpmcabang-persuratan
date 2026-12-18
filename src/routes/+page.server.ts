import { redirect } from '@sveltejs/kit';
import { and, count, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { activityLogs, events, letters, organizationSettings } from '#lib/server/db/schema.js';
import { todayIsoJakarta } from '#lib/utils/date.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');

	const today = todayIsoJakarta();
	const monthPrefix = today.slice(0, 7); // YYYY-MM
	const monthStart = `${monthPrefix}-01`;
	const monthEnd = `${monthPrefix}-31`;

	const [{ incomingMonth }] = await db
		.select({ incomingMonth: count() })
		.from(letters)
		.where(
			and(
				eq(letters.direction, 'incoming'),
				gte(letters.dateMasehi, monthStart),
				lte(letters.dateMasehi, monthEnd)
			)
		);

	const [{ outgoingMonth }] = await db
		.select({ outgoingMonth: count() })
		.from(letters)
		.where(
			and(
				eq(letters.direction, 'outgoing'),
				gte(letters.dateMasehi, monthStart),
				lte(letters.dateMasehi, monthEnd)
			)
		);

	const [{ unreportedCount }] = await db
		.select({ unreportedCount: count() })
		.from(letters)
		.where(and(eq(letters.direction, 'incoming'), eq(letters.status, 'received')));

	const upcomingEvents = await db
		.select()
		.from(events)
		.where(gte(events.eventDate, today))
		.orderBy(events.eventDate)
		.limit(5);

	const recentLogs = await db
		.select()
		.from(activityLogs)
		.orderBy(desc(activityLogs.createdAt))
		.limit(8);

	const [org] = await db
		.select({ lastBackupAt: organizationSettings.lastBackupAt })
		.from(organizationSettings)
		.limit(1);

	let backupReminder = false;
	if (!org?.lastBackupAt) {
		backupReminder = true;
	} else {
		const diffDays = (Date.now() - new Date(org.lastBackupAt).getTime()) / (1000 * 60 * 60 * 24);
		if (diffDays > 7) backupReminder = true;
	}

	return {
		stats: {
			incomingMonth: Number(incomingMonth),
			outgoingMonth: Number(outgoingMonth),
			unreportedCount: Number(unreportedCount)
		},
		upcomingEvents,
		recentLogs,
		backupReminder,
		lastBackupAt: org?.lastBackupAt ?? null
	};
};
