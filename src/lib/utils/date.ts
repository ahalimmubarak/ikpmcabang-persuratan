const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const INDONESIAN_MONTHS = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember'
];

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const HIJRI_MONTHS = [
	'Muharram',
	'Safar',
	'Rabiul Awal',
	'Rabiul Akhir',
	'Jumadil Awal',
	'Jumadil Akhir',
	'Rajab',
	"Sya'ban",
	'Ramadhan',
	'Syawal',
	"Dzulqa'dah",
	'Dzulhijjah'
];

export function toRomanMonth(month1to12: number): string {
	return ROMAN_MONTHS[month1to12 - 1] || 'I';
}

export function formatMasehiIndonesia(dateStr: string): string {
	if (!dateStr) return '';
	const [y, m, d] = dateStr.split('-').map(Number);
	if (!y || !m || !d) return dateStr;
	return `${String(d).padStart(2, '0')} ${INDONESIAN_MONTHS[m - 1] || ''} ${y}`;
}

export function formatHariTanggalIndonesia(dateStr: string): string {
	if (!dateStr) return '';
	const [y, m, d] = dateStr.split('-').map(Number);
	if (!y || !m || !d) return dateStr;
	const dt = new Date(Date.UTC(y, m - 1, d));
	const dayName = INDONESIAN_DAYS[dt.getUTCDay()] || '';
	return `${dayName}, ${String(d).padStart(2, '0')} ${INDONESIAN_MONTHS[m - 1] || ''} ${y}`;
}

// Konversi Masehi (YYYY-MM-DD) ke Hijriyah dengan koreksi manual (-1, 0, +1 hari)
export function toHijriDate(dateStr: string, offsetDays = 0): string {
	if (!dateStr) return '';
	const [y, m, d] = dateStr.split('-').map(Number);
	if (!y || !m || !d) return '';

	const dt = new Date(Date.UTC(y, m - 1, d + offsetDays, 12, 0, 0));
	try {
		const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
			day: 'numeric',
			month: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});
		const parts = fmt.formatToParts(dt);
		const dayRaw = parts.find((p) => p.type === 'day')?.value || '1';
		const day = String(Number(dayRaw)).padStart(2, '0');
		const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
		const year = parts.find((p) => p.type === 'year')?.value;
		const monthName = HIJRI_MONTHS[month - 1] || 'Muharram';
		return `${day} ${monthName} ${year}`;
	} catch {
		return '';
	}
}

export function formatDualDate(dateStr: string, hijriOffset = 0): { hijri: string; masehi: string; combined: string } {
	const hijri = toHijriDate(dateStr, hijriOffset);
	const masehi = formatMasehiIndonesia(dateStr);
	return {
		hijri,
		masehi,
		combined: hijri ? `${hijri} / ${masehi}` : masehi
	};
}

export function todayIsoJakarta(): string {
	return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
}
