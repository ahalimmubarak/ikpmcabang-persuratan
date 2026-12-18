import path from 'node:path';
import { createRequire } from 'node:module';
import { getFileRecordAndBuffer } from '../storage.js';
import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
import { parseInlineFormatting } from '#lib/utils/rich-text.js';
import type { OutgoingContent, OrgInfo, SignerInfo } from '#lib/components/LetterPreview.svelte';

const require = createRequire(import.meta.url);
const PdfPrinter = require('pdfmake/js/Printer.js').default;

function mmToPt(mm: number): number {
	return (mm * 72) / 25.4;
}

async function fileIdToDataUri(fileId: number | null | undefined): Promise<string | null> {
	if (!fileId) return null;
	const res = await getFileRecordAndBuffer(fileId);
	if (!res) return null;
	if (!res.record.mimeType.startsWith('image/')) return null;
	return `data:${res.record.mimeType};base64,${res.buffer.toString('base64')}`;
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
	content: OutgoingContent;
}): Promise<Buffer> {
	const fontsDir = path.resolve(process.cwd(), 'fonts', 'Tinos');
	const printer = new PdfPrinter({
		Tinos: {
			normal: path.join(fontsDir, 'Tinos-Regular.ttf'),
			bold: path.join(fontsDir, 'Tinos-Bold.ttf'),
			italics: path.join(fontsDir, 'Tinos-Italic.ttf'),
			bolditalics: path.join(fontsDir, 'Tinos-BoldItalic.ttf')
		}
	});

	const logoUri = await fileIdToDataUri(params.org?.logoFileId);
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

	// Margin: kiri 25mm, atas 15mm, kanan 20mm, bawah 20mm
	const leftM = mmToPt(25);
	const topM = mmToPt(15);
	const rightM = mmToPt(20);
	const bottomM = mmToPt(20);
	const contentWidth = pageWidth - leftM - rightM;

	const indentVal = params.content.useFirstLineIndent ? mmToPt(12.5) : 0;
	const formatName = (s: SignerInfo | null) =>
		!s ? '................................' : s.title ? `${s.name}, ${s.title}` : s.name;

	const bodyStack: unknown[] = [];

	// 1. KOP SURAT
	const contactParts = [
		params.org?.phone ? `Telp: ${params.org.phone}` : '',
		params.org?.email ? `Email: ${params.org.email}` : '',
		params.org?.website || ''
	]
		.filter(Boolean)
		.join('  |  ');

	bodyStack.push({
		columns: [
			logoUri
				? { image: logoUri, width: 72, margin: [0, 0, 10, 0] }
				: { text: '', width: 72 },
			{
				width: '*',
				alignment: 'center',
				stack: [
					{
						text: (params.org?.institutionName || 'NAMA LEMBAGA').toUpperCase(),
						bold: true,
						fontSize: 13,
						lineHeight: 1.15
					},
					...(params.org?.subInstitutionName
						? [
								{
									text: params.org.subInstitutionName.toUpperCase(),
									bold: true,
									fontSize: 12,
									lineHeight: 1.15
								}
							]
						: []),
					{ text: params.org?.address || '', fontSize: 9.5, margin: [0, 2, 0, 0], lineHeight: 1.2 },
					...(contactParts ? [{ text: contactParts, fontSize: 9, lineHeight: 1.2 }] : [])
				]
			}
		]
	});

	// Garis ganda kop (#000000): tebal 2px, jarak 2px, tipis 0.75px
	bodyStack.push({
		margin: [0, 5, 0, 12],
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
						['Hal', ':', { text: params.subject, bold: true }]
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
				fontSize: 11
			},
			{
				width: 195,
				alignment: 'right',
				fontSize: 11,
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
		fontSize: 11.5,
		stack: [
			{ text: 'Kepada Yth.' },
			{ text: params.content.recipientName || '................................', bold: true },
			...(params.content.recipientPlace
				? [{ text: 'di' }, { text: params.content.recipientPlace, margin: [24, 0, 0, 0] }]
				: [])
		]
	});

	// 4. SALAM PEMBUKA (ITALIC) & ISI
	bodyStack.push({
		text: params.content.openingGreeting || "Assalamu'alaikum Warahmatullahi Wabarakatuh",
		italics: true,
		fontSize: 11.5,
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
			lineHeight: 1.5,
			fontSize: 11.5,
			margin: [bodyIndentLeft, 0, 0, 8]
		});
	}

	for (const para of params.content.bodyParagraphs || []) {
		if (para.trim()) {
			bodyStack.push({
				text: toPdfRuns(para),
				alignment: 'justify',
				leadingIndent: indentVal,
				lineHeight: 1.5,
				fontSize: 11.5,
				margin: [bodyIndentLeft, 0, 0, 8]
			});
		}
	}

	// 5. DETAIL ACARA
	if (params.content.hasEventDetails) {
		bodyStack.push({
			margin: [bodyIndentLeft + 20, 4, 0, 10],
			table: {
				widths: [90, 10, '*'],
				body: [
					[
						'Hari / Tanggal',
						':',
						params.content.eventDate ? formatHariTanggalIndonesia(params.content.eventDate) : '-'
					],
					['Waktu', ':', params.content.eventTime || '-'],
					['Tempat', ':', params.content.eventLocation || '-'],
					['Acara', ':', { text: params.content.eventName || '-', bold: true }]
				]
			},
			layout: 'noBorders',
			fontSize: 11.5
		});
	}

	if (params.content.closingParagraph?.trim()) {
		bodyStack.push({
			text: toPdfRuns(params.content.closingParagraph),
			alignment: 'justify',
			leadingIndent: indentVal,
			lineHeight: 1.5,
			fontSize: 11.5,
			margin: [bodyIndentLeft, 0, 0, 8]
		});
	}

	const closingGreetingText =
		params.content.closingGreeting ?? "Wassalamu'alaikum Warahmatullahi Wabarakatuh";
	if (closingGreetingText.trim()) {
		bodyStack.push({
			text: closingGreetingText,
			italics: true,
			fontSize: 11.5,
			margin: [bodyIndentLeft, 0, 0, 18]
		});
	}

	// 6. BLOK PENGESAHAN (2 atau 3 kolom) + TTD & STEMPEL di bawah teks
	const buildSignerColumn = (
		label: string,
		signer: SignerInfo | null,
		sigUri: string | null,
		withStamp: boolean
	) => {
		const bgLayer: unknown[] = [];

		if (withStamp && stampUri) {
			const stampSize = 58 * (params.content.stampScale || 1);
			bgLayer.push({
				image: stampUri,
				width: stampSize,
				opacity: 0.72,
				relativePosition: {
					x: (params.content.stampOffsetX || 0) * 0.75,
					y: 18 + (params.content.stampOffsetY || 0) * 0.75
				}
			});
		}

		if (sigUri) {
			bgLayer.push({
				image: sigUri,
				fit: [95, 48],
				alignment: 'center',
				relativePosition: { x: 0, y: 18 }
			});
		}

		return {
			width: '*',
			alignment: 'center',
			stack: [
				...bgLayer,
				{ text: label, fontSize: 11 },
				{ text: ' ', margin: [0, 26, 0, 26] },
				{ text: formatName(signer), bold: true, decoration: 'underline', fontSize: 11 }
			]
		};
	};

	const sigCols = [
		buildSignerColumn(s1?.positionLabel || 'Ketua', s1, s1Sig, true),
		buildSignerColumn(s2?.positionLabel || 'Sekretaris', s2, s2Sig, false)
	];
	if (params.content.signatureColumns === 3) {
		sigCols.push(
			buildSignerColumn(params.content.signer3Label || 'Mengetahui,', s3, s3Sig, false)
		);
	}

	bodyStack.push({
		unbreakable: true,
		columns: sigCols,
		columnGap: 16,
		margin: [0, 8, 0, 12]
	});

	// 7. CATATAN & TEMBUSAN
	if (params.content.showCatatan && params.content.catatanText?.trim()) {
		bodyStack.push({
			margin: [0, 14, 0, 0],
			fontSize: 10,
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
			fontSize: 10,
			stack: [
				{ text: 'Tembusan:', bold: true, decoration: 'underline', margin: [0, 0, 0, 2] },
				{ ol: tembusanItems }
			]
		});
	}

	const docDefinition = {
		pageSize: { width: pageWidth, height: pageHeight },
		pageMargins: [leftM, topM, rightM, bottomM],
		defaultStyle: {
			font: 'Tinos',
			color: '#000000',
			fontSize: 11.5
		},
		content: bodyStack
	};

	const pdfDoc = await printer.createPdfKitDocument(docDefinition);
	return await new Promise<Buffer>((resolve, reject) => {
		const chunks: Buffer[] = [];
		pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
		pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
		pdfDoc.on('error', reject);
		pdfDoc.end();
	});
}
