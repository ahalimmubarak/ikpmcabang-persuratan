import { eq, inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { letters, letterTypes, organizationSettings, signers } from '#lib/server/db/schema.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ params }) => {
	const token = params.token?.trim() || '';
	if (!token || token.length < 8) {
		return { found: false as const };
	}

	const [letter] = await db
		.select({
			id: letters.id,
			direction: letters.direction,
			letterNumber: letters.letterNumber,
			dateMasehi: letters.dateMasehi,
			dateHijri: letters.dateHijri,
			subject: letters.subject,
			party: letters.party,
			status: letters.status,
			contentJson: letters.contentJson,
			typeName: letterTypes.name
		})
		.from(letters)
		.leftJoin(letterTypes, eq(letters.letterTypeId, letterTypes.id))
		.where(eq(letters.verificationToken, token))
		.limit(1);

	if (!letter) {
		return { found: false as const };
	}

	const [org] = await db
		.select({
			institutionName: organizationSettings.institutionName,
			subInstitutionName: organizationSettings.subInstitutionName,
			institutionCode: organizationSettings.institutionCode
		})
		.from(organizationSettings)
		.limit(1);

	const content = (letter.contentJson as {
		signer1Id?: number | null;
		signer2Id?: number | null;
		signer3Id?: number | null;
		signatureColumns?: number;
	} | null) ?? {};

	const signerIds = [content.signer1Id, content.signer2Id, content.signer3Id].filter(
		(id): id is number => typeof id === 'number' && id > 0
	);

	let signerNames: string[] = [];
	if (signerIds.length > 0) {
		const rows = await db
			.select({ name: signers.name, title: signers.title, positionLabel: signers.positionLabel })
			.from(signers)
			.where(inArray(signers.id, signerIds));
		signerNames = rows.map((r) => `${r.title ? `${r.name}, ${r.title}` : r.name} (${r.positionLabel})`);
	}

	return {
		found: true as const,
		org: org ?? null,
		letter: {
			letterNumber: letter.letterNumber,
			dateMasehi: letter.dateMasehi,
			dateHijri: letter.dateHijri,
			subject: letter.subject,
			party: letter.party,
			status: letter.status,
			typeName: letter.typeName,
			signerNames
		}
	};
};
