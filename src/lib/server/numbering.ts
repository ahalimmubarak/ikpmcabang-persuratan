import { and, eq, ne, sql } from 'drizzle-orm';
import { db } from './db/index.js';
import { letters, letterTypes, numberCounters, organizationSettings, sections } from './db/schema.js';
import { toRomanMonth } from '../utils/date.js';

export interface NumberingParams {
	year: number;
	month: number; // 1..12
	sectionId: number;
	letterTypeId: number;
}

export function isSpecialLetterNumber(letterNumber: string | null | undefined): boolean {
	if (!letterNumber) return false;
	return /^(istimewa|ist\.?)$/i.test(letterNumber.trim());
}

/**
 * Memastikan nomor surat belum dipakai oleh surat lain,
 * kecuali untuk nomor khusus seperti ISTIMEWA / IST yang boleh dipakai berulang.
 */
export async function assertUniqueLetterNumber(
	executor: Pick<typeof db, 'select'>,
	letterNumber: string | null | undefined,
	excludeLetterId?: number
): Promise<void> {
	const cleaned = letterNumber?.trim();
	if (!cleaned || isSpecialLetterNumber(cleaned)) return;

	const condition = excludeLetterId
		? and(eq(letters.letterNumber, cleaned), ne(letters.id, excludeLetterId))
		: eq(letters.letterNumber, cleaned);

	const [dup] = await executor
		.select({ id: letters.id })
		.from(letters)
		.where(condition)
		.limit(1);

	if (dup) {
		throw new Error(`Nomor surat "${cleaned}" sudah digunakan oleh surat lain.`);
	}
}

export function buildFormattedLetterNumber(params: {
	sequenceNumber: number;
	institutionCode: string;
	sectionCode: string;
	letterTypeCode: string;
	month: number;
	year: number;
}): string {
	const roman = toRomanMonth(params.month);
	// Tanpa spasi sekitar garis miring sesuai pedoman: 33/IKPM-Jambi/B-g/V/2021
	const cleanInst = params.institutionCode.replace(/\s+/g, '');
	const cleanSec = params.sectionCode.replace(/\s+/g, '');
	const cleanType = params.letterTypeCode.replace(/\s+/g, '');
	return `${params.sequenceNumber}/${cleanInst}/${cleanSec}-${cleanType}/${roman}/${params.year}`;
}

async function resolveScopeAndMeta(
	params: NumberingParams,
	executor: Pick<typeof db, 'select'> = db
) {
	const [org] = await executor.select().from(organizationSettings).limit(1);
	const [sec] = await executor.select().from(sections).where(eq(sections.id, params.sectionId)).limit(1);
	const [lt] = await executor.select().from(letterTypes).where(eq(letterTypes.id, params.letterTypeId)).limit(1);

	if (!org || !sec || !lt) {
		throw new Error('Data organisasi, kode bagian, atau jenis surat tidak ditemukan.');
	}

	const useCombined = org.numberingMode === 'combined' && lt.useCombinedNumber;
	const scopeKey = useCombined ? 'ALL' : lt.code;

	return { org, sec, lt, scopeKey };
}

// Pratinjau nomor berikutnya tanpa mengubah counter
export async function previewNextLetterNumber(params: NumberingParams) {
	const { org, sec, lt, scopeKey } = await resolveScopeAndMeta(params);

	const [counter] = await db
		.select()
		.from(numberCounters)
		.where(and(eq(numberCounters.year, params.year), eq(numberCounters.scopeKey, scopeKey)))
		.limit(1);

	const nextSeq = (counter?.lastNumber ?? 0) + 1;
	const formattedNumber = buildFormattedLetterNumber({
		sequenceNumber: nextSeq,
		institutionCode: org.institutionCode,
		sectionCode: sec.code,
		letterTypeCode: lt.code,
		month: params.month,
		year: params.year
	});

	return {
		sequenceNumber: nextSeq,
		formattedNumber,
		scopeKey
	};
}

// Pastikan baris counter tersedia sebelum transaksi FOR UPDATE (menghindari gap-lock deadlock saat awal tahun)
export async function ensureCounterRow(year: number, scopeKey: string) {
	await db.execute(
		sql`INSERT IGNORE INTO number_counters (year, scope_key, last_number, updated_at) VALUES (${year}, ${scopeKey}, 0, NOW())`
	);
}

export async function ensureCounterForParams(params: NumberingParams) {
	const { scopeKey } = await resolveScopeAndMeta(params, db);
	await ensureCounterRow(params.year, scopeKey);
}

// Alokasi nomor atomik di dalam transaksi MySQL menggunakan SELECT ... FOR UPDATE
// Mencegah nomor ganda meski ada permintaan paralel bersamaan
export async function allocateNextLetterNumber(
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	params: NumberingParams
) {
	const { org, sec, lt, scopeKey } = await resolveScopeAndMeta(params, tx);

	// Kunci baris dengan FOR UPDATE agar transaksi paralel antre dengan aman
	let [rows] = await tx.execute(
		sql`SELECT id, last_number FROM number_counters WHERE year = ${params.year} AND scope_key = ${scopeKey} FOR UPDATE`
	);
	let rowList = rows as unknown as Array<{ id: number; last_number: number }>;

	if (rowList.length === 0) {
		await tx.execute(
			sql`INSERT IGNORE INTO number_counters (year, scope_key, last_number, updated_at) VALUES (${params.year}, ${scopeKey}, 0, NOW())`
		);
		[rows] = await tx.execute(
			sql`SELECT id, last_number FROM number_counters WHERE year = ${params.year} AND scope_key = ${scopeKey} FOR UPDATE`
		);
		rowList = rows as unknown as Array<{ id: number; last_number: number }>;
	}

	const currentLast = rowList[0]?.last_number ?? 0;
	const nextSeq = currentLast + 1;

	await tx
		.update(numberCounters)
		.set({ lastNumber: nextSeq, updatedAt: new Date() })
		.where(and(eq(numberCounters.year, params.year), eq(numberCounters.scopeKey, scopeKey)));

	const formattedNumber = buildFormattedLetterNumber({
		sequenceNumber: nextSeq,
		institutionCode: org.institutionCode,
		sectionCode: sec.code,
		letterTypeCode: lt.code,
		month: params.month,
		year: params.year
	});

	return {
		sequenceNumber: nextSeq,
		formattedNumber,
		scopeKey
	};
}
