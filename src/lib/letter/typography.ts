export type BodyFontSizePt = 11 | 11.5 | 12;

// Token tipografi tunggal sesuai pedoman OPPM/Gontor untuk Preview, PDF, dan Word
export const LETTER_TYPOGRAPHY = {
	kopInstitutionPt: 16,
	kopSubInstitutionPt: 16,
	kopAddressPt: 8.5,
	tembusanPt: 10,
	defaultBodyPt: 12 as BodyFontSizePt,
	kopLineHeight: 1.2,
	kopAddressLineHeight: 1.3,
	bodyLineHeight: 1.5,
	colorBlack: '#000000',
	colorMuted: '#000000',
	colorLink: '#0000EE'
} as const;

export function resolveBodyFontSizePt(val?: string | number | null): BodyFontSizePt {
	const num = Number(val);
	if (num === 11 || num === 11.5 || num === 12) return num;
	return LETTER_TYPOGRAPHY.defaultBodyPt;
}

export function ptToDocxHalfPoint(pt: number): number {
	return Math.round(pt * 2);
}

// Pisahkan baris kop berdasarkan <br> atau newline secara aman
export function splitKopLines(text: string): string[] {
	if (!text) return [];
	return text
		.split(/<br\s*\/?>|\r?\n/gi)
		.map((l) => l.trim())
		.filter(Boolean);
}
