import type { LayoutServerLoad } from './$types.js';
import { db } from '#lib/server/db/index.js';
import { organizationSettings } from '#lib/server/db/schema.js';

export const load: LayoutServerLoad = async ({ locals }) => {
	const [org] = await db
		.select({
			institutionCode: organizationSettings.institutionCode,
			subInstitutionName: organizationSettings.subInstitutionName,
			appLogoFileId: organizationSettings.appLogoFileId,
			logoFileId: organizationSettings.logoFileId
		})
		.from(organizationSettings)
		.limit(1);

	const effectiveLogoId = org?.appLogoFileId ?? org?.logoFileId ?? null;

	return {
		user: locals.user ?? null,
		orgName: org?.institutionCode || 'Sistem Persuratan',
		subOrgName: org?.subInstitutionName || '',
		appLogoUrl: effectiveLogoId ? `/api/public/app-logo?v=${effectiveLogoId}` : null
	};
};
