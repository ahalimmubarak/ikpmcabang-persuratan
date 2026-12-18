import { json, error } from '@sveltejs/kit';
import { previewNextLetterNumber } from '#lib/server/numbering.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ url, locals }) => {
	if (!locals.user) throw error(401, 'Tidak terautentikasi.');

	const dateStr = url.searchParams.get('date') || '';
	const sectionId = Number(url.searchParams.get('sectionId'));
	const letterTypeId = Number(url.searchParams.get('letterTypeId'));

	const [year, month] = dateStr.split('-').map(Number);
	if (!year || !month || !sectionId || !letterTypeId) {
		throw error(400, 'Parameter tanggal, bagian, atau jenis surat tidak lengkap.');
	}

	try {
		const preview = await previewNextLetterNumber({
			year,
			month,
			sectionId,
			letterTypeId
		});
		return json(preview);
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Gagal menghitung pratinjau nomor.' },
			{ status: 400 }
		);
	}
};
