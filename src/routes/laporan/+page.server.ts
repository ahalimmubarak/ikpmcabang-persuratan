import { redirect } from '@sveltejs/kit';
import { buildLetterReport } from '#lib/server/reports.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) throw redirect(303, '/login');

	const currentYear = new Date().getFullYear();
	const year = Number(url.searchParams.get('year')) || currentYear;
	const monthParam = url.searchParams.get('month');
	const month = monthParam ? Number(monthParam) : null;

	const report = await buildLetterReport({ year, month });

	return {
		year,
		month,
		report
	};
};
