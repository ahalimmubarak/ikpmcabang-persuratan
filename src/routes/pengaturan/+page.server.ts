import { fail, redirect } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/server/db/index.js';
import {
	letterTypes,
	organizationSettings,
	sections,
	signers,
	users
} from '#lib/server/db/schema.js';
import { hashPassword, verifyPassword } from '#lib/server/auth.js';
import { saveUploadedFile } from '#lib/server/storage.js';
import { logActivity } from '#lib/server/audit.js';
import type { Actions, PageServerLoad } from './$types.js';

const orgSchema = z.object({
	institutionName: z.string().trim().min(2, 'Nama lembaga wajib diisi'),
	subInstitutionName: z.string().trim().default(''),
	institutionCode: z
		.string()
		.trim()
		.min(2, 'Kode lembaga wajib diisi')
		.refine((v) => !/\s/.test(v), 'Kode lembaga tidak boleh mengandung spasi'),
	address: z.string().trim().min(5, 'Alamat sekretariat wajib diisi'),
	email: z.string().trim().default(''),
	website: z.string().trim().default(''),
	phone: z.string().trim().default(''),
	kopVariant: z.enum(['color', 'bw']),
	numberingMode: z.enum(['combined', 'per_type']),
	hijriOffset: z.coerce.number().int().min(-1).max(1),
	bodyFontSizePt: z.enum(['11', '11.5', '12']).default('12')
});

const sectionSchema = z.object({
	id: z.coerce.number().int().optional(),
	code: z
		.string()
		.trim()
		.toUpperCase()
		.min(1, 'Kode bagian wajib diisi')
		.max(10)
		.regex(/^[A-Z0-9]+$/, 'Kode bagian harus huruf kapital/angka tanpa spasi'),
	name: z.string().trim().min(2, 'Nama bagian wajib diisi'),
	isActive: z.boolean()
});

const letterTypeSchema = z.object({
	id: z.coerce.number().int().optional(),
	code: z
		.string()
		.trim()
		.toLowerCase()
		.min(1, 'Kode jenis wajib diisi')
		.max(10)
		.regex(/^[a-z0-9]+$/, 'Kode jenis harus huruf kecil/angka tanpa spasi'),
	name: z.string().trim().min(2, 'Nama jenis surat wajib diisi'),
	defaultPaperSize: z.enum(['A4', 'F4']),
	useCombinedNumber: z.boolean(),
	isActive: z.boolean()
});

const signerSchema = z.object({
	id: z.coerce.number().int().optional(),
	name: z.string().trim().min(2, 'Nama penandatangan wajib diisi'),
	title: z.string().trim().default(''),
	positionLabel: z.string().trim().min(2, 'Jabatan wajib diisi'),
	isActive: z.boolean()
});

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/login');

	const [org] = await db.select().from(organizationSettings).limit(1);
	const sectionList = await db.select().from(sections).orderBy(asc(sections.code));
	const letterTypeList = await db.select().from(letterTypes).orderBy(asc(letterTypes.code));
	const signerList = await db.select().from(signers).orderBy(asc(signers.id));

	return {
		org: org ?? null,
		sections: sectionList,
		letterTypes: letterTypeList,
		signers: signerList
	};
};

export const actions: Actions = {
	saveOrg: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');

		const formData = await request.formData();
		const parsed = orgSchema.safeParse({
			institutionName: formData.get('institutionName'),
			subInstitutionName: formData.get('subInstitutionName'),
			institutionCode: formData.get('institutionCode'),
			address: formData.get('address'),
			email: formData.get('email'),
			website: formData.get('website'),
			phone: formData.get('phone'),
			kopVariant: formData.get('kopVariant'),
			numberingMode: formData.get('numberingMode'),
			hijriOffset: formData.get('hijriOffset'),
			bodyFontSizePt: formData.get('bodyFontSizePt') || '12'
		});

		if (!parsed.success) {
			return fail(400, { section: 'org', error: parsed.error.issues[0]?.message || 'Data tidak valid.' });
		}

		const [existing] = await db.select().from(organizationSettings).limit(1);
		let logoFileId = formData.get('removeLogo') === 'on' ? null : (existing?.logoFileId ?? null);
		let appLogoFileId = formData.get('removeAppLogo') === 'on' ? null : (existing?.appLogoFileId ?? null);
		let stampFileId = formData.get('removeStamp') === 'on' ? null : (existing?.stampFileId ?? null);

		try {
			const logoFile = formData.get('logoFile');
			if (logoFile instanceof File && logoFile.size > 0) {
				const saved = await saveUploadedFile({
					file: logoFile,
					category: 'logo',
					allowedKinds: ['png', 'jpg', 'webp'],
					maxBytes: 5 * 1024 * 1024
				});
				logoFileId = saved.id;
			}

			const appLogoFile = formData.get('appLogoFile');
			if (appLogoFile instanceof File && appLogoFile.size > 0) {
				const saved = await saveUploadedFile({
					file: appLogoFile,
					category: 'logo',
					allowedKinds: ['png', 'jpg', 'webp'],
					maxBytes: 5 * 1024 * 1024
				});
				appLogoFileId = saved.id;
			}

			const stampFile = formData.get('stampFile');
			if (stampFile instanceof File && stampFile.size > 0) {
				const saved = await saveUploadedFile({
					file: stampFile,
					category: 'stamp',
					allowedKinds: ['png', 'webp'],
					maxBytes: 5 * 1024 * 1024
				});
				stampFileId = saved.id;
			}
		} catch (err) {
			return fail(400, {
				section: 'org',
				error: err instanceof Error ? err.message : 'Gagal mengunggah berkas.'
			});
		}

		if (existing) {
			await db
				.update(organizationSettings)
				.set({
					...parsed.data,
					logoFileId,
					appLogoFileId,
					stampFileId,
					updatedAt: new Date()
				})
				.where(eq(organizationSettings.id, existing.id));
		} else {
			await db.insert(organizationSettings).values({
				...parsed.data,
				logoFileId,
				appLogoFileId,
				stampFileId
			});
		}

		await logActivity({
			userId: locals.user.id,
			action: 'UPDATE_ORG_SETTINGS',
			entityType: 'organization_settings',
			summary: `Memperbarui profil organisasi (${parsed.data.institutionCode})`,
			ipAddress: locals.clientIp
		});

		return { section: 'org', success: 'Pengaturan organisasi berhasil disimpan.' };
	},

	saveSection: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const parsed = sectionSchema.safeParse({
			id: formData.get('id') || undefined,
			code: formData.get('code'),
			name: formData.get('name'),
			isActive: formData.get('isActive') === 'on' || formData.get('isActive') === 'true'
		});

		if (!parsed.success) {
			return fail(400, { section: 'sections', error: parsed.error.issues[0]?.message });
		}

		try {
			if (parsed.data.id) {
				await db
					.update(sections)
					.set({
						code: parsed.data.code,
						name: parsed.data.name,
						isActive: parsed.data.isActive
					})
					.where(eq(sections.id, parsed.data.id));
			} else {
				await db.insert(sections).values({
					code: parsed.data.code,
					name: parsed.data.name,
					isActive: parsed.data.isActive
				});
			}
		} catch {
			return fail(400, { section: 'sections', error: `Kode bagian "${parsed.data.code}" sudah digunakan.` });
		}

		await logActivity({
			userId: locals.user.id,
			action: 'SAVE_SECTION',
			entityType: 'sections',
			summary: `Menyimpan kode bagian ${parsed.data.code} (${parsed.data.name})`,
			ipAddress: locals.clientIp
		});

		return { section: 'sections', success: 'Kode bagian berhasil disimpan.' };
	},

	saveLetterType: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const parsed = letterTypeSchema.safeParse({
			id: formData.get('id') || undefined,
			code: formData.get('code'),
			name: formData.get('name'),
			defaultPaperSize: formData.get('defaultPaperSize'),
			useCombinedNumber:
				formData.get('useCombinedNumber') === 'on' || formData.get('useCombinedNumber') === 'true',
			isActive: formData.get('isActive') === 'on' || formData.get('isActive') === 'true'
		});

		if (!parsed.success) {
			return fail(400, { section: 'types', error: parsed.error.issues[0]?.message });
		}

		try {
			if (parsed.data.id) {
				await db
					.update(letterTypes)
					.set({
						code: parsed.data.code,
						name: parsed.data.name,
						defaultPaperSize: parsed.data.defaultPaperSize,
						useCombinedNumber: parsed.data.useCombinedNumber,
						isActive: parsed.data.isActive
					})
					.where(eq(letterTypes.id, parsed.data.id));
			} else {
				await db.insert(letterTypes).values({
					code: parsed.data.code,
					name: parsed.data.name,
					defaultPaperSize: parsed.data.defaultPaperSize,
					useCombinedNumber: parsed.data.useCombinedNumber,
					isActive: parsed.data.isActive
				});
			}
		} catch {
			return fail(400, { section: 'types', error: `Kode jenis "${parsed.data.code}" sudah digunakan.` });
		}

		await logActivity({
			userId: locals.user.id,
			action: 'SAVE_LETTER_TYPE',
			entityType: 'letter_types',
			summary: `Menyimpan jenis surat "${parsed.data.name}" (kode: ${parsed.data.code})`,
			ipAddress: locals.clientIp
		});

		return { section: 'types', success: 'Jenis surat berhasil disimpan.' };
	},

	saveSigner: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const parsed = signerSchema.safeParse({
			id: formData.get('id') || undefined,
			name: formData.get('name'),
			title: formData.get('title'),
			positionLabel: formData.get('positionLabel'),
			isActive: formData.get('isActive') === 'on' || formData.get('isActive') === 'true'
		});

		if (!parsed.success) {
			return fail(400, { section: 'signers', error: parsed.error.issues[0]?.message });
		}

		let signatureFileId: number | undefined;
		const sigFile = formData.get('signatureFile');
		if (sigFile instanceof File && sigFile.size > 0) {
			try {
				const saved = await saveUploadedFile({
					file: sigFile,
					category: 'signature',
					allowedKinds: ['png', 'webp'],
					maxBytes: 3 * 1024 * 1024
				});
				signatureFileId = saved.id;
			} catch (err) {
				return fail(400, {
					section: 'signers',
					error: err instanceof Error ? err.message : 'Gagal mengunggah TTD.'
				});
			}
		}

		if (parsed.data.id) {
			await db
				.update(signers)
				.set({
					name: parsed.data.name,
					title: parsed.data.title,
					positionLabel: parsed.data.positionLabel,
					isActive: parsed.data.isActive,
					...(signatureFileId ? { signatureFileId } : {}),
					updatedAt: new Date()
				})
				.where(eq(signers.id, parsed.data.id));
		} else {
			await db.insert(signers).values({
				name: parsed.data.name,
				title: parsed.data.title,
				positionLabel: parsed.data.positionLabel,
				isActive: parsed.data.isActive,
				signatureFileId: signatureFileId ?? null
			});
		}

		await logActivity({
			userId: locals.user.id,
			action: 'SAVE_SIGNER',
			entityType: 'signers',
			summary: `Menyimpan data penandatangan "${parsed.data.name}" (${parsed.data.positionLabel})`,
			ipAddress: locals.clientIp
		});

		return { section: 'signers', success: 'Data penandatangan berhasil disimpan.' };
	},

	changePassword: async ({ request, locals }) => {
		if (!locals.user) throw redirect(303, '/login');
		const formData = await request.formData();

		const currentPassword = String(formData.get('currentPassword') || '');
		const newPassword = String(formData.get('newPassword') || '');
		const confirmPassword = String(formData.get('confirmPassword') || '');

		if (newPassword.length < 8) {
			return fail(400, { section: 'password', error: 'Password baru minimal 8 karakter.' });
		}
		if (newPassword !== confirmPassword) {
			return fail(400, { section: 'password', error: 'Konfirmasi password tidak cocok.' });
		}

		const [user] = await db.select().from(users).where(eq(users.id, locals.user.id)).limit(1);
		if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
			return fail(400, { section: 'password', error: 'Password saat ini salah.' });
		}

		const newHash = await hashPassword(newPassword);
		await db
			.update(users)
			.set({ passwordHash: newHash, mustChangePassword: false, updatedAt: new Date() })
			.where(eq(users.id, user.id));

		await logActivity({
			userId: user.id,
			action: 'CHANGE_PASSWORD',
			entityType: 'user',
			entityId: user.id,
			summary: 'Mengganti password melalui halaman Pengaturan',
			ipAddress: locals.clientIp
		});

		return { section: 'password', success: 'Password berhasil diperbarui.' };
	}
};
