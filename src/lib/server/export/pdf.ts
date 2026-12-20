import path from 'node:path';
import { createRequire } from 'node:module';
import QRCode from 'qrcode';
import { getFileRecordAndBuffer } from '../storage.js';
import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
import { parseInlineFormatting } from '#lib/utils/rich-text.js';
import { LETTER_TYPOGRAPHY, resolveBodyFontSizePt, splitKopLines } from '#lib/letter/typography.js';
import type { ImageTransform, OutgoingContent, OrgInfo, SignerInfo } from '#lib/components/LetterPreview.svelte';

const require = createRequire(import.meta.url);
const pdfmake = require('pdfmake');

function mmToPt(mm: number): number {
	return (mm * 72) / 25.4;
}

function getImageDimensions(buf: Buffer, mimeType: string): { width: number; height: number } | null {
	try {
		if (mimeType === 'image/png' && buf.length >= 24) {
			return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
		}
		if (mimeType === 'image/jpeg') {
			let i = 2;
			while (i + 9 < buf.length) {
				if (buf[i] === 0xff) {
					const marker = buf[i + 1];
					if (marker >= 0xc0 && marker <= 0xc3) {
						return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
					}
					const len = buf.readUInt16BE(i + 2);
					i += 2 + len;
				} else {
					i++;
				}
			}
		}
	} catch {
		// abaikan
	}
	return null;
}

async function fileIdToAsset(fileId: number | null | undefined): Promise<{
	dataUri: string;
	width: number;
	height: number;
} | null> {
	if (!fileId) return null;
	const res = await getFileRecordAndBuffer(fileId);
	if (!res) return null;
	if (res.record.mimeType !== 'image/png' && res.record.mimeType !== 'image/jpeg') return null;
	const dims = getImageDimensions(res.buffer, res.record.mimeType) ?? { width: 100, height: 100 };
	return {
		dataUri: `data:${res.record.mimeType};base64,${res.buffer.toString('base64')}`,
		width: dims.width,
		height: dims.height
	};
}

async function fileIdToDataUri(fileId: number | null | undefined): Promise<string | null> {
	const asset = await fileIdToAsset(fileId);
	return asset?.dataUri ?? null;
}

export async function generateOutgoingLetterPdf(params: {
	org: OrgInfo | null;
	signers: SignerInfo[];
	letterNumber: string | null;
	dateMasehi: string;
	hijriOffset: number;
	attachment: string;
	subject: string;
	paperSize: 'A4' | 'F4';
	verificationUrl?: string;
	content: OutgoingContent;
}): Promise<Buffer> {
	const fontsDir = path.resolve(process.cwd(), 'fonts');
	pdfmake.setFonts({
		Tinos: {
			normal: path.join(fontsDir, 'Tinos', 'Tinos-Regular.ttf'),
			bold: path.join(fontsDir, 'Tinos', 'Tinos-Bold.ttf'),
			italics: path.join(fontsDir, 'Tinos', 'Tinos-Italic.ttf'),
			bolditalics: path.join(fontsDir, 'Tinos', 'Tinos-BoldItalic.ttf')
		},
		Arimo: {
			normal: path.join(fontsDir, 'Arimo', 'Arimo-Regular.ttf'),
			bold: path.join(fontsDir, 'Arimo', 'Arimo-Bold.ttf'),
			italics: path.join(fontsDir, 'Arimo', 'Arimo-Italic.ttf'),
			bolditalics: path.join(fontsDir, 'Arimo', 'Arimo-BoldItalic.ttf')
		}
	});
	pdfmake.setLocalAccessPolicy(() => true);
	pdfmake.setUrlAccessPolicy(() => false);

	const logoAsset = await fileIdToAsset(params.org?.logoFileId);
	const logoUri = logoAsset?.dataUri ?? null;
	const stampUri = params.content.showStamp ? await fileIdToDataUri(params.org?.stampFileId) : null;

	const s1 = params.signers.find((s) => s.id === params.content.signer1Id) ?? null;
	const s2 = params.signers.find((s) => s.id === params.content.signer2Id) ?? null;
	const s3 = params.signers.find((s) => s.id === params.content.signer3Id) ?? null;

	const s1Sig = params.content.showSignatureImages ? await fileIdToDataUri(s1?.signatureFileId) : null;
	const s2Sig = params.content.showSignatureImages ? await fileIdToDataUri(s2?.signatureFileId) : null;
	const s3Sig = params.content.showSignatureImages ? await fileIdToDataUri(s3?.signatureFileId) : null;

	const dualDate = formatDualDate(params.dateMasehi, params.hijriOffset);
	const pageWidth = params.paperSize === 'F4' ? 610 : 595;
	const pageHeight = params.paperSize === 'F4' ? 935 : 842;

	// Margin: kiri 25mm, atas 10mm, kanan 20mm, bawah 20mm
	const leftM = mmToPt(25);
	const topM = mmToPt(10);
	const rightM = mmToPt(20);
	const bottomM = mmToPt(20);
	const contentWidth = pageWidth - leftM - rightM;

	const bodyPt = resolveBodyFontSizePt(params.org?.bodyFontSizePt);
	const indentVal = params.content.useFirstLineIndent ? mmToPt(12.5) : 0;
	const formatName = (s: SignerInfo | null) =>
		!s ? '................................' : s.title ? `${s.name}, ${s.title}` : s.name;

	const bodyStack: unknown[] = [];

	// 1. KOP SURAT (logo diperbesar di kiri, teks 16pt & alamat 8pt pepet 3pt/4px di bawah sub-lembaga)
	const websiteRaw = params.org?.website?.trim() || '';
	const websiteHref = websiteRaw
		? websiteRaw.startsWith('http://') || websiteRaw.startsWith('https://')
			? websiteRaw
			: `https://${websiteRaw}`
		: '';

	const instLines = splitKopLines(params.org?.institutionName || 'NAMA LEMBAGA');
	const subLines = params.org?.subInstitutionName
		? splitKopLines(params.org.subInstitutionName)
		: [];
	const totalKopLines = instLines.length + subLines.length;
	const textBlockH = totalKopLines * LETTER_TYPOGRAPHY.kopInstitutionPt * LETTER_TYPOGRAPHY.kopLineHeight;
	const maxLogoW = 96;
	const maxLogoH = 84;
	let actualLogoH = 0;
	if (logoAsset && logoAsset.width > 0 && logoAsset.height > 0) {
		const scale = Math.min(maxLogoW / logoAsset.width, maxLogoH / logoAsset.height);
		actualLogoH = logoAsset.height * scale;
	}
	const logoTopMargin = actualLogoH > 0 && textBlockH > actualLogoH ? (textBlockH - actualLogoH) / 2 : 0;
	const textTopMargin = actualLogoH > textBlockH ? (actualLogoH - textBlockH) / 2 : 0;

	bodyStack.push({
		columns: [
			logoUri
				? { image: logoUri, fit: [maxLogoW, maxLogoH], width: maxLogoW, margin: [0, logoTopMargin, 0, 0] }
				: { text: '', width: maxLogoW },
			{
				width: '*',
				alignment: 'center',
				font: 'Tinos',
				margin: [-26, textTopMargin, 0, 0],
				stack: [
					...instLines.map((line) => ({
						text: line.toUpperCase(),
						bold: true,
						fontSize: LETTER_TYPOGRAPHY.kopInstitutionPt,
						lineHeight: LETTER_TYPOGRAPHY.kopLineHeight
					})),
					...subLines.map((line) => ({
						text: line.toUpperCase(),
						bold: true,
						fontSize: LETTER_TYPOGRAPHY.kopSubInstitutionPt,
						lineHeight: LETTER_TYPOGRAPHY.kopLineHeight
					}))
				]
			}
		]
	});

	// Alamat & kontak 8.5pt, dukung <br>/newline atau otomatis turun 2 baris bila mentok, pepet ~6px ke sub-lembaga
	const addrLines = splitKopLines(params.org?.address || '');
	const contactRuns: unknown[] = [
		...(params.org?.phone ? [{ text: ` | Telp: ${params.org.phone}` }] : []),
		...(params.org?.email ? [{ text: ` | Email: ${params.org.email}` }] : []),
		...(websiteRaw
			? [
					{ text: ' | ' },
					{
						text: websiteRaw,
						link: websiteHref,
						color: LETTER_TYPOGRAPHY.colorLink,
						decoration: 'underline'
					}
				]
			: [])
	];

	const kopAddrStack = (addrLines.length > 0 ? addrLines : ['']).map((line, idx, arr) => ({
		text: idx === arr.length - 1 ? [{ text: line }, ...contactRuns] : [{ text: line }]
	}));

	bodyStack.push({
		stack: kopAddrStack,
		alignment: 'center',
		font: 'Tinos',
		fontSize: LETTER_TYPOGRAPHY.kopAddressPt,
		color: LETTER_TYPOGRAPHY.colorMuted,
		lineHeight: LETTER_TYPOGRAPHY.kopAddressLineHeight,
		margin: [0, 4.5, 0, 0]
	});

	// Garis ganda kop (#000000) pepet ~4px (3pt) ke alamat/kontak: tebal 2px, jarak 2px, tipis 0.75px
	bodyStack.push({
		margin: [0, 3, 0, 12],
		canvas: [
			{ type: 'line', x1: 0, y1: 0, x2: contentWidth, y2: 0, lineWidth: 2, lineColor: '#000000' },
			{ type: 'line', x1: 0, y1: 3, x2: contentWidth, y2: 3, lineWidth: 0.75, lineColor: '#000000' }
		]
	});

	// 2. META SURAT & TANGGAL GANDA
	const bodyIndentLeft = 50;

	bodyStack.push({
		columns: [
			{
				width: '*',
				table: {
					widths: [42, 8, '*'],
					body: [
						['Nomor', ':', params.letterNumber || '(Draf)'],
						['Lamp.', ':', params.attachment || '-'],
						['Perihal', ':', { text: splitKopLines(params.subject).join('\n'), bold: true }]
					]
				},
				layout: {
					hLineWidth: () => 0,
					vLineWidth: () => 0,
					paddingLeft: () => 0,
					paddingRight: () => 0,
					paddingTop: () => 1,
					paddingBottom: () => 1
				},
				fontSize: bodyPt
			},
			{
				width: 195,
				alignment: 'right',
				fontSize: bodyPt,
				stack: [
					{
						text: [
							{ text: 'Jambi, ' },
							{ text: dualDate.hijri, decoration: 'underline' }
						]
					},
					{ text: dualDate.masehi }
				]
			}
		],
		margin: [0, 0, 0, 14]
	});

	// 3. TUJUAN & ISI SURAT (pas sejajar dengan awalan isi Nomor/Lamp/Hal)

	bodyStack.push({
		margin: [bodyIndentLeft, 0, 0, 12],
		fontSize: bodyPt,
		stack: [
			{ text: 'Kepada Yth.' },
			{
				text: splitKopLines(params.content.recipientName || '................................').join('\n'),
				bold: true
			},
			...(params.content.recipientPlace
				? [{ text: 'di' }, { text: params.content.recipientPlace, margin: [24, 0, 0, 0] }]
				: [])
		]
	});

	// 4. SALAM PEMBUKA (ITALIC) & ISI
	bodyStack.push({
		text: params.content.openingGreeting || "Assalamu'alaikum Warahmatullahi Wabarakatuh",
		italics: true,
		fontSize: bodyPt,
		margin: [bodyIndentLeft, 0, 0, 8]
	});

	const toPdfRuns = (text: string) =>
		parseInlineFormatting(text).map((s) => ({
			text: s.text,
			...(s.bold ? { bold: true } : {}),
			...(s.italic ? { italics: true } : {})
		}));

	if (params.content.openingParagraph?.trim()) {
		bodyStack.push({
			text: toPdfRuns(params.content.openingParagraph),
			alignment: 'justify',
			leadingIndent: indentVal,
			lineHeight: LETTER_TYPOGRAPHY.bodyLineHeight,
			fontSize: bodyPt,
			margin: [bodyIndentLeft, 0, 0, 8]
		});
	}

	for (const para of params.content.bodyParagraphs || []) {
		if (para.trim()) {
			bodyStack.push({
				text: toPdfRuns(para),
				alignment: 'justify',
				leadingIndent: indentVal,
				lineHeight: LETTER_TYPOGRAPHY.bodyLineHeight,
				fontSize: bodyPt,
				margin: [bodyIndentLeft, 0, 0, 8]
			});
		}
	}

	// 5. DETAIL ACARA (margin kiri mengikuti Indent baris pertama)
	if (params.content.hasEventDetails) {
		bodyStack.push({
			margin: [bodyIndentLeft + indentVal, 4, 0, 10],
			table: {
				widths: [90, 10, '*'],
				body: [
					[
						'Hari/Tanggal',
						':',
						params.content.eventDate ? formatHariTanggalIndonesia(params.content.eventDate) : '-'
					],
					['Waktu', ':', params.content.eventTime || '-'],
					['Tempat', ':', params.content.eventLocation || '-'],
					['Acara', ':', params.content.eventName || '-']
				]
			},
			layout: {
				hLineWidth: () => 0,
				vLineWidth: () => 0,
				paddingLeft: () => 0,
				paddingRight: () => 0,
				paddingTop: () => 1,
				paddingBottom: () => 1
			},
			fontSize: bodyPt
		});
	}

	if (params.content.closingParagraph?.trim()) {
		bodyStack.push({
			text: toPdfRuns(params.content.closingParagraph),
			alignment: 'justify',
			leadingIndent: indentVal,
			lineHeight: LETTER_TYPOGRAPHY.bodyLineHeight,
			fontSize: bodyPt,
			margin: [bodyIndentLeft, 0, 0, 8]
		});
	}

	const closingGreetingText =
		params.content.closingGreeting ?? "Wassalamu'alaikum Warahmatullahi Wabarakatuh";
	if (closingGreetingText.trim()) {
		bodyStack.push({
			text: closingGreetingText,
			italics: true,
			fontSize: bodyPt,
			margin: [bodyIndentLeft, 0, 0, 18]
		});
	}

	// 6. BLOK PENGESAHAN (2 atau 3 kolom) + TTD & STEMPEL di bawah teks, posisi & rotasi persis pratinjau
	const makeRotatedSvgNode = (
		dataUri: string,
		imgSize: number,
		rotateDeg: number,
		opacity: number,
		relX: number,
		relY: number
	) => {
		// Beri ruang kanvas 1.45x agar sudut gambar saat diputar tidak terpotong
		const box = Math.round(imgSize * 1.45);
		const pad = (box - imgSize) / 2;
		const cx = box / 2;
		const svg = `<svg width="${box}" height="${box}" viewBox="0 0 ${box} ${box}"><g opacity="${opacity}" transform="rotate(${rotateDeg} ${cx} ${cx})"><image href="${dataUri}" x="${pad}" y="${pad}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid meet"/></g></svg>`;
		return {
			svg,
			width: box,
			height: box,
			relativePosition: { x: relX, y: relY - pad }
		};
	};

	const buildSignerColumn = (
		label: string,
		signer: SignerInfo | null,
		sigUri: string | null,
		sigTransform: ImageTransform | undefined,
		withStamp: boolean,
		showPositionBelow = false
	) => {
		const bgLayer: unknown[] = [];
		const boxHeight = 60; // h-20 (80px = 60pt)
		const labelHeight = 14;

		if (withStamp && stampUri) {
			const stampSize = 54 * (params.content.stampScale || 1); // 72px = 54pt
			const rot = params.content.stampRotate || 0;
			const relX = (params.content.stampOffsetX || 0) * 0.75;
			const relY = labelHeight + (boxHeight - stampSize) / 2 + (params.content.stampOffsetY || 0) * 0.75;
			if (rot !== 0) {
				bgLayer.push(makeRotatedSvgNode(stampUri, stampSize, rot, 0.72, relX, relY));
			} else {
				bgLayer.push({
					image: stampUri,
					height: stampSize,
					opacity: 0.72,
					relativePosition: { x: relX, y: relY }
				});
			}
		}

		if (sigUri) {
			const t = sigTransform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 };
			const sigH = 48 * (t.scale || 1); // 64px = 48pt
			const relX = (t.offsetX || 0) * 0.75;
			const relY = labelHeight + (boxHeight - sigH) / 2 + (t.offsetY || 0) * 0.75;
			if (t.rotate) {
				bgLayer.push(makeRotatedSvgNode(sigUri, sigH, t.rotate, 1, relX, relY));
			} else {
				bgLayer.push({
					image: sigUri,
					height: sigH,
					relativePosition: { x: relX, y: relY }
				});
			}
		}

		return {
			width: '*',
			alignment: 'center',
			stack: [
				...bgLayer,
				{ text: label, fontSize: bodyPt },
				{ text: ' ', margin: [0, 26, 0, 26] },
				{ text: formatName(signer), bold: true, decoration: 'underline', fontSize: bodyPt },
				...(showPositionBelow && signer?.positionLabel
					? [{ text: signer.positionLabel, fontSize: bodyPt }]
					: [])
			]
		};
	};

	const sigCols = [
		buildSignerColumn(s1?.positionLabel || 'Ketua', s1, s1Sig, params.content.sig1Transform, true),
		buildSignerColumn(s2?.positionLabel || 'Sekretaris', s2, s2Sig, params.content.sig2Transform, false)
	];

	bodyStack.push({
		unbreakable: true,
		columns: sigCols,
		columnGap: 16,
		margin: [0, 8, 0, 12]
	});

	if (params.content.signatureColumns === 3) {
		bodyStack.push({
			unbreakable: true,
			margin: [0, 10, 0, 12],
			columns: [
				{ width: '25%', text: '' },
				{
					...buildSignerColumn(
						params.content.signer3Label || 'Mengetahui,',
						s3,
						s3Sig,
						params.content.sig3Transform,
						false,
						true
					),
					width: '50%'
				},
				{ width: '25%', text: '' }
			]
		});
	}

	// 7. CATATAN & TEMBUSAN
	if (params.content.showCatatan && params.content.catatanText?.trim()) {
		bodyStack.push({
			margin: [0, 14, 0, 0],
			fontSize: LETTER_TYPOGRAPHY.tembusanPt,
			color: LETTER_TYPOGRAPHY.colorMuted,
			stack: [
				{ text: 'Catatan:', bold: true, decoration: 'underline', margin: [0, 0, 0, 2] },
				{ text: toPdfRuns(params.content.catatanText) }
			]
		});
	}

	const tembusanItems = (params.content.tembusanList || []).filter((t) => t.trim());
	if (params.content.showTembusan && tembusanItems.length > 0) {
		bodyStack.push({
			margin: [0, params.content.showCatatan && params.content.catatanText?.trim() ? 8 : 14, 0, 0],
			fontSize: LETTER_TYPOGRAPHY.tembusanPt,
			color: LETTER_TYPOGRAPHY.colorMuted,
			stack: [
				{ text: 'Tembusan:', bold: true, decoration: 'underline', margin: [0, 0, 0, 2] },
				{ ol: tembusanItems }
			]
		});
	}

	const qrDataUrl =
		params.verificationUrl && params.content.showQrCode !== false
			? await QRCode.toDataURL(params.verificationUrl, { width: 140, margin: 1 })
			: null;

	const docDefinition = {
		pageSize: { width: pageWidth, height: pageHeight },
		pageMargins: [leftM, topM, rightM, bottomM],
		defaultStyle: {
			font: 'Arimo',
			color: LETTER_TYPOGRAPHY.colorBlack,
			fontSize: bodyPt
		},
		...(qrDataUrl
			? {
					footer: (currentPage: number, pageCount: number) => {
						if (currentPage !== pageCount) return null;
						return {
							margin: [leftM, 4, rightM, 0],
							columns: [
								{
									width: '*',
									alignment: 'right',
									fontSize: 8,
									color: LETTER_TYPOGRAPHY.colorMuted,
									margin: [0, 8, 8, 0],
									stack: [
										{ text: 'Keaslian surat dapat diverifikasi' },
										{ text: 'melalui QR Code ini.' }
									]
								},
								{
									image: qrDataUrl,
									width: 42,
									height: 42,
									link: params.verificationUrl
								}
							]
						};
					}
				}
			: {}),
		content: bodyStack
	};

	const doc = pdfmake.createPdf(docDefinition);
	const buf = await doc.getBuffer();
	return Buffer.from(buf);
}
