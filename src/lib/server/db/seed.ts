import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { db, pool } from './index.js';
import { users, organizationSettings, sections, letterTypes, signers } from './schema.js';

export async function runSeed() {
	console.log('[Seed] Memeriksa data awal...');

	// 1. Buat akun admin awal hanya jika tabel users masih kosong
	const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(users);
	if (Number(totalUsers) === 0) {
		const username = process.env.ADMIN_USERNAME?.trim() || 'sekretaris';
		const rawPassword = process.env.ADMIN_PASSWORD?.trim() || 'sekretaris123';
		const passwordHash = await bcrypt.hash(rawPassword, 12);

		await db.insert(users).values({
			username,
			passwordHash,
			mustChangePassword: true
		});
		console.log(`[Seed] Akun awal dibuat untuk username: "${username}" (wajib ganti password saat login pertama).`);
	}

	// 2. Pengaturan organisasi default jika masih kosong
	const [{ totalOrg }] = await db.select({ totalOrg: count() }).from(organizationSettings);
	if (Number(totalOrg) === 0) {
		await db.insert(organizationSettings).values({
			institutionName: 'IKATAN KELUARGA PONDOK MODERN (IKPM)',
			subInstitutionName: 'PIMPINAN CABANG JAMBI',
			institutionCode: 'IKPM-Jambi',
			address: 'Jl. Contoh Alamat Sekretariat No. 1, Kota Jambi',
			email: 'sekretariat@ikpm-cabang.or.id',
			website: 'https://ikpm-cabang.or.id',
			phone: '0812-0000-0000',
			kopVariant: 'color',
			numberingMode: 'combined',
			hijriOffset: 0
		});
		console.log('[Seed] Pengaturan organisasi default dibuat.');
	}

	// 3. Kode Bagian default (A, B, C)
	const [{ totalSections }] = await db.select({ totalSections: count() }).from(sections);
	if (Number(totalSections) === 0) {
		await db.insert(sections).values([
			{ code: 'A', name: 'Pimpinan / Ketua', isActive: true },
			{ code: 'B', name: 'Sekretariat', isActive: true },
			{ code: 'C', name: 'Bendahara', isActive: true }
		]);
		console.log('[Seed] Kode bagian default (A, B, C) dibuat.');
	}

	// 4. Jenis Surat default (a..k sesuai pedoman)
	const [{ totalTypes }] = await db.select({ totalTypes: count() }).from(letterTypes);
	if (Number(totalTypes) === 0) {
		await db.insert(letterTypes).values([
			{ code: 'a', name: 'Surat Izin', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'b', name: 'Surat Keterangan Jalan', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'c', name: 'Surat Instruksi', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'd', name: 'Surat Keputusan (SK)', defaultPaperSize: 'F4', useCombinedNumber: true, isActive: true },
			{ code: 'e', name: 'Surat Pemberitahuan', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'f', name: 'Surat Permohonan', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'g', name: 'Surat Mohon Pinjaman', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'h', name: 'Undangan', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'i', name: 'Nota Dinas', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'j', name: 'Surat Tugas', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true },
			{ code: 'k', name: 'Memo', defaultPaperSize: 'A4', useCombinedNumber: true, isActive: true }
		]);
		console.log('[Seed] Jenis surat default (a-k) dibuat.');
	}

	// 5. Penandatangan default (Ketua & Sekretaris)
	const [{ totalSigners }] = await db.select({ totalSigners: count() }).from(signers);
	if (Number(totalSigners) === 0) {
		await db.insert(signers).values([
			{ name: 'Nama Ketua Cabang', title: '', positionLabel: 'Ketua Pimpinan Cabang', isActive: true },
			{ name: 'Nama Sekretaris', title: '', positionLabel: 'Sekretaris', isActive: true }
		]);
		console.log('[Seed] Penandatangan default dibuat.');
	}

	console.log('[Seed] Selesai.');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
	runSeed()
		.then(async () => {
			await pool.end();
			process.exit(0);
		})
		.catch(async (err) => {
			console.error('[Seed] Gagal:', err);
			await pool.end();
			process.exit(1);
		});
}
