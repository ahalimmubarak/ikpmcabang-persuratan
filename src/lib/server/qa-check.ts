import { toHijriDate } from '#lib/utils/date.js';

export interface QaWarning {
	code: string;
	severity: 'warning' | 'error';
	message: string;
}

export interface QaCheckInput {
	letterNumber: string | null;
	status: string;
	dateMasehi: string;
	dateHijri: string;
	hijriOffset: number;
	subject: string;
	content: {
		signatureColumns?: number;
		signer1Id?: number | null;
		signer2Id?: number | null;
		signer3Id?: number | null;
		showStamp?: boolean;
		stampOffsetX?: number;
		stampOffsetY?: number;
		stampScale?: number;
	};
	signers: Array<{ id: number; name: string; title: string }>;
}

// Checklist QA otomatis sebelum ekspor PDF
export function runLetterQaCheck(input: QaCheckInput): QaWarning[] {
	const warnings: QaWarning[] = [];

	// 1. Cek nomor surat (spasi & status draf)
	if (!input.letterNumber) {
		warnings.push({
			code: 'NO_NUMBER',
			severity: 'warning',
			message: 'Surat masih berstatus Draf dan belum memiliki nomor resmi.'
		});
	} else if (/\s/.test(input.letterNumber)) {
		warnings.push({
			code: 'NUMBER_HAS_SPACE',
			severity: 'error',
			message: `Nomor surat "${input.letterNumber}" mengandung spasi. Sesuai pedoman, tidak boleh ada spasi di sekitar garis miring.`
		});
	}

	// 2. Cek sinkronisasi tanggal Hijriyah & Masehi
	const expectedHijri = toHijriDate(input.dateMasehi, input.hijriOffset);
	if (!input.dateHijri || (expectedHijri && input.dateHijri !== expectedHijri)) {
		warnings.push({
			code: 'HIJRI_OUT_OF_SYNC',
			severity: 'warning',
			message: `Tanggal Hijriyah belum sinkron dengan Masehi + koreksi (${expectedHijri}).`
		});
	}

	// 3. Cek nama/gelar penandatangan
	const selectedIds = [input.content.signer1Id, input.content.signer2Id];
	if (input.content.signatureColumns === 3) {
		selectedIds.push(input.content.signer3Id);
	}

	selectedIds.forEach((sid, idx) => {
		if (!sid) {
			warnings.push({
				code: `SIGNER_${idx + 1}_EMPTY`,
				severity: 'warning',
				message: `Penandatangan kolom ${idx + 1} belum dipilih.`
			});
			return;
		}
		const signer = input.signers.find((s) => s.id === sid);
		if (!signer || !signer.name.trim() || signer.name.startsWith('Nama ')) {
			warnings.push({
				code: `SIGNER_${idx + 1}_PLACEHOLDER`,
				severity: 'warning',
				message: `Nama penandatangan kolom ${idx + 1} masih kosong atau masih menggunakan teks bawaan.`
			});
		}
	});

	// 4. Cek safe area margin untuk stempel & perihal panjang
	if (input.content.showStamp) {
		const x = input.content.stampOffsetX ?? 0;
		const y = input.content.stampOffsetY ?? 0;
		const scale = input.content.stampScale ?? 1;
		if (x < -80 || x > 150 || Math.abs(y) > 50 || scale > 2) {
			warnings.push({
				code: 'STAMP_OUT_OF_SAFE_AREA',
				severity: 'warning',
				message: 'Posisi atau ukuran stempel berisiko melewati safe area margin atau menutupi teks nama.'
			});
		}
	}

	if (!input.subject.trim()) {
		warnings.push({
			code: 'SUBJECT_EMPTY',
			severity: 'error',
			message: 'Perihal surat masih kosong.'
		});
	}

	return warnings;
}
