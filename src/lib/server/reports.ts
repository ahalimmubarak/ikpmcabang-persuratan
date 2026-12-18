import { and, eq, gte, lte } from 'drizzle-orm';
import { db } from './db/index.js';
import { letters, letterTypes } from './db/schema.js';

export interface ReportRow {
	category: string;
	incomingCount: number;
	outgoingCount: number;
	cancelledCount: number;
	total: number;
}

export async function buildLetterReport(params: { year: number; month?: number | null }) {
	const start = params.month
		? `${params.year}-${String(params.month).padStart(2, '0')}-01`
		: `${params.year}-01-01`;
	const end = params.month
		? `${params.year}-${String(params.month).padStart(2, '0')}-31`
		: `${params.year}-12-31`;

	const rows = await db
		.select({
			direction: letters.direction,
			status: letters.status,
			typeName: letterTypes.name
		})
		.from(letters)
		.leftJoin(letterTypes, eq(letters.letterTypeId, letterTypes.id))
		.where(and(gte(letters.dateMasehi, start), lte(letters.dateMasehi, end)));

	const map = new Map<string, ReportRow>();

	const ensureRow = (key: string): ReportRow => {
		let r = map.get(key);
		if (!r) {
			r = { category: key, incomingCount: 0, outgoingCount: 0, cancelledCount: 0, total: 0 };
			map.set(key, r);
		}
		return r;
	};

	for (const item of rows) {
		const cat = item.direction === 'incoming' ? 'Surat Masuk' : item.typeName || 'Surat Keluar Lainnya';
		const r = ensureRow(cat);
		if (item.direction === 'incoming') {
			r.incomingCount += 1;
		} else if (item.status === 'cancelled') {
			r.cancelledCount += 1;
		} else {
			r.outgoingCount += 1;
		}
		r.total += 1;
	}

	const list = Array.from(map.values()).sort((a, b) => a.category.localeCompare(b.category));
	const totals = list.reduce(
		(acc, r) => ({
			incomingCount: acc.incomingCount + r.incomingCount,
			outgoingCount: acc.outgoingCount + r.outgoingCount,
			cancelledCount: acc.cancelledCount + r.cancelledCount,
			total: acc.total + r.total
		}),
		{ incomingCount: 0, outgoingCount: 0, cancelledCount: 0, total: 0 }
	);

	return { rows: list, totals, start, end };
}
