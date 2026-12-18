import type { LayoutServerLoad } from './$types.js';
import { db } from '#lib/server/db/index.js';
import { organizationSettings } from '#lib/server/db/schema.js';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user) {
		return { user: null, orgName: 'Sistem Persuratan' };
	}

	const [org] = await db
		.select({
			institutionCode: organizationSettings.institutionCode,
			subInstitutionName: organizationSettings.subInstitutionName
		})
		.from(organizationSettings)
		.limit(1);

	return {
		user: locals.user,
		orgName: org?.institutionCode || 'Sistem Persuratan',
		subOrgName: org?.subInstitutionName || ''
	};
};
