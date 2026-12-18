import { error } from '@sveltejs/kit';
import { getFileRecordAndBuffer } from '#lib/server/storage.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ params, locals, url }) => {
	if (!locals.user) {
		throw error(401, 'Tidak terautentikasi.');
	}

	const fileId = Number(params.id);
	if (!Number.isInteger(fileId) || fileId <= 0) {
		throw error(400, 'ID berkas tidak valid.');
	}

	const result = await getFileRecordAndBuffer(fileId);
	if (!result) {
		throw error(404, 'Berkas tidak ditemukan.');
	}

	const download = url.searchParams.get('download') === '1';
	const disposition = download ? 'attachment' : 'inline';
	const safeFilename = result.record.originalName.replace(/["\r\n]/g, '_');

	return new Response(new Uint8Array(result.buffer), {
		headers: {
			'Content-Type': result.record.mimeType,
			'Content-Disposition': `${disposition}; filename="${safeFilename}"`,
			'Cache-Control': 'private, max-age=300'
		}
	});
};
