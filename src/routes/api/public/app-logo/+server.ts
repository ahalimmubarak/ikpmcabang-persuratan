import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { organizationSettings } from '#lib/server/db/schema.js';
import { getFileRecordAndBuffer } from '#lib/server/storage.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async () => {
	const [org] = await db
		.select({
			appLogoFileId: organizationSettings.appLogoFileId,
			logoFileId: organizationSettings.logoFileId
		})
		.from(organizationSettings)
		.limit(1);

	const targetFileId = org?.appLogoFileId ?? org?.logoFileId ?? null;
	if (!targetFileId) {
		throw error(404, 'Logo aplikasi belum diatur.');
	}

	const result = await getFileRecordAndBuffer(targetFileId);
	if (!result) {
		throw error(404, 'Berkas logo tidak ditemukan.');
	}

	return new Response(new Uint8Array(result.buffer), {
		headers: {
			'Content-Type': result.record.mimeType,
			'Cache-Control': 'public, max-age=300'
		}
	});
};
