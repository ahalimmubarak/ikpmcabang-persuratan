import {
	AlignmentType,
	BorderStyle,
	Document,
	ImageRun,
	Packer,
	Paragraph,
	Table,
	TableCell,
	TableRow,
	TextRun,
	WidthType,
	convertMillimetersToTwip
} from 'docx';
import { getFileRecordAndBuffer } from '../storage.js';
import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
import { parseInlineFormatting } from '#lib/utils/rich-text.js';
import type { OutgoingContent, OrgInfo, SignerInfo } from '#lib/components/LetterPreview.svelte';

async function loadImgBuffer(fileId: number | null | undefined) {
	if (!fileId) return null;
	const res = await getFileRecordAndBuffer(fileId);
	if (!res || !res.record.mimeType.startsWith('image/')) return null;
	return res.buffer;
}

export async function generateOutgoingLetterDocx(params: {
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
	const dualDate = formatDualDate(params.dateMasehi, params.hijriOffset);
	const logoBuf = await loadImgBuffer(params.org?.logoFileId);

	const s1 = params.signers.find((s) => s.id === params.content.signer1Id) ?? null;
	const s2 = params.signers.find((s) => s.id === params.content.signer2Id) ?? null;
	const s3 = params.signers.find((s) => s.id === params.content.signer3Id) ?? null;

	const s1Sig = params.content.showSignatureImages ? await loadImgBuffer(s1?.signatureFileId) : null;
	const s2Sig = params.content.showSignatureImages ? await loadImgBuffer(s2?.signatureFileId) : null;
	const s3Sig = params.content.showSignatureImages ? await loadImgBuffer(s3?.signatureFileId) : null;

	const formatName = (s: SignerInfo | null) =>
		!s ? '................................' : s.title ? `${s.name}, ${s.title}` : s.name;

	const noBorders = {
		top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
		bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
		left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
		right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
	};

	const children: (Paragraph | Table)[] = [];

	// Kop Surat
	const contactParts = [
		params.org?.phone ? `Telp: ${params.org.phone}` : '',
		params.org?.email ? `Email: ${params.org.email}` : '',
		params.org?.website || ''
	]
		.filter(Boolean)
		.join(' | ');

	children.push(
		new Table({
			width: { size: 100, type: WidthType.PERCENTAGE },
			rows: [
				new TableRow({
					children: [
						new TableCell({
							width: { size: 15, type: WidthType.PERCENTAGE },
							borders: noBorders,
							children: logoBuf
								? [
										new Paragraph({
											children: [
												new ImageRun({
													data: logoBuf,
													transformation: { width: 76, height: 76 },
													type: 'png'
												})
											]
										})
									]
								: [new Paragraph('')]
						}),
						new TableCell({
							width: { size: 85, type: WidthType.PERCENTAGE },
							borders: noBorders,
							children: [
								new Paragraph({
									alignment: AlignmentType.CENTER,
									children: [
										new TextRun({
											text: (params.org?.institutionName || 'NAMA LEMBAGA').toUpperCase(),
											bold: true,
											size: 26,
											font: 'Times New Roman'
										})
									]
								}),
								...(params.org?.subInstitutionName
									? [
											new Paragraph({
												alignment: AlignmentType.CENTER,
												children: [
													new TextRun({
														text: params.org.subInstitutionName.toUpperCase(),
														bold: true,
														size: 24,
														font: 'Times New Roman'
													})
												]
											})
										]
									: []),
								new Paragraph({
									alignment: AlignmentType.CENTER,
									children: [
										new TextRun({
											text: params.org?.address || '',
											size: 19,
											font: 'Times New Roman'
										})
									]
								}),
								...(contactParts
									? [
											new Paragraph({
												alignment: AlignmentType.CENTER,
												children: [
													new TextRun({ text: contactParts, size: 18, font: 'Times New Roman' })
												]
											})
										]
									: [])
							]
						})
					]
				})
			]
		})
	);

	// Garis ganda kop
	children.push(
		new Paragraph({
			border: {
				bottom: { style: BorderStyle.DOUBLE, size: 12, color: '000000' }
			},
			spacing: { after: 200 },
			children: []
		})
	);

	// Meta & Tanggal Ganda
	children.push(
		new Table({
			width: { size: 100, type: WidthType.PERCENTAGE },
			rows: [
				new TableRow({
					children: [
						new TableCell({
							width: { size: 60, type: WidthType.PERCENTAGE },
							borders: noBorders,
							children: [
								new Paragraph({
									children: [
										new TextRun({
											text: `Nomor : ${params.letterNumber || '(Draf)'}`,
											size: 22,
											font: 'Times New Roman'
										})
									]
								}),
								new Paragraph({
									children: [
										new TextRun({
											text: `Lamp.  : ${params.attachment || '-'}`,
											size: 22,
											font: 'Times New Roman'
										})
									]
								}),
								new Paragraph({
									children: [
										new TextRun({ text: 'Hal      : ', size: 22, font: 'Times New Roman' }),
										new TextRun({
											text: params.subject,
											bold: true,
											size: 22,
											font: 'Times New Roman'
										})
									]
								})
							]
						}),
						new TableCell({
							width: { size: 40, type: WidthType.PERCENTAGE },
							borders: noBorders,
							children: [
								new Paragraph({
									alignment: AlignmentType.RIGHT,
									children: [
										new TextRun({ text: 'Jambi, ', size: 22, font: 'Times New Roman' }),
										new TextRun({
											text: dualDate.hijri,
											underline: {},
											size: 22,
											font: 'Times New Roman'
										})
									]
								}),
								new Paragraph({
									alignment: AlignmentType.RIGHT,
									children: [
										new TextRun({ text: dualDate.masehi, size: 22, font: 'Times New Roman' })
									]
								})
							]
						})
					]
				})
			]
		})
	);

	const bodyLeftTwip = convertMillimetersToTwip(18);

	// Tujuan
	children.push(
		new Paragraph({
			spacing: { before: 240 },
			indent: { left: bodyLeftTwip },
			children: [new TextRun({ text: 'Kepada Yth.', size: 23, font: 'Times New Roman' })]
		}),
		new Paragraph({
			indent: { left: bodyLeftTwip },
			children: [
				new TextRun({
					text: params.content.recipientName || '................................',
					bold: true,
					size: 23,
					font: 'Times New Roman'
				})
			]
		}),
		...(params.content.recipientPlace
			? [
					new Paragraph({
						indent: { left: bodyLeftTwip },
						children: [
							new TextRun({
								text: 'di',
								size: 23,
								font: 'Times New Roman'
							})
						]
					}),
					new Paragraph({
						spacing: { after: 200 },
						indent: { left: bodyLeftTwip + convertMillimetersToTwip(10) },
						children: [
							new TextRun({
								text: params.content.recipientPlace,
								size: 23,
								font: 'Times New Roman'
							})
						]
					})
				]
			: [])
	);

	// Salam pembuka italic
	children.push(
		new Paragraph({
			spacing: { after: 160 },
			indent: { left: bodyLeftTwip },
			children: [
				new TextRun({
					text: params.content.openingGreeting || "Assalamu'alaikum Warahmatullahi Wabarakatuh",
					italics: true,
					size: 23,
					font: 'Times New Roman'
				})
			]
		})
	);

	const indentSpec = {
		left: bodyLeftTwip,
		...(params.content.useFirstLineIndent ? { firstLine: convertMillimetersToTwip(12.5) } : {})
	};

	const addBodyPara = (text: string) => {
		if (!text.trim()) return;
		const runs = parseInlineFormatting(text).map(
			(s) =>
				new TextRun({
					text: s.text,
					bold: s.bold,
					italics: s.italic,
					size: 23,
					font: 'Times New Roman'
				})
		);
		children.push(
			new Paragraph({
				alignment: AlignmentType.JUSTIFIED,
				indent: indentSpec,
				spacing: { line: 360, after: 160 },
				children: runs
			})
		);
	};

	addBodyPara(params.content.openingParagraph || '');
	for (const p of params.content.bodyParagraphs || []) addBodyPara(p);

	if (params.content.hasEventDetails) {
		const eventRows: Array<[string, string]> = [
			[
				'Hari / Tanggal',
				params.content.eventDate ? formatHariTanggalIndonesia(params.content.eventDate) : '-'
			],
			['Waktu', params.content.eventTime || '-'],
			['Tempat', params.content.eventLocation || '-'],
			['Acara', params.content.eventName || '-']
		];
		children.push(
			new Table({
				width: { size: 90, type: WidthType.PERCENTAGE },
				rows: eventRows.map(
					([k, v]) =>
						new TableRow({
							children: [
								new TableCell({
									width: { size: 28, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: k, size: 23, font: 'Times New Roman' })]
										})
									]
								}),
								new TableCell({
									width: { size: 5, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: ':', size: 23, font: 'Times New Roman' })]
										})
									]
								}),
								new TableCell({
									width: { size: 67, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: v, size: 23, font: 'Times New Roman' })]
										})
									]
								})
							]
						})
				)
			})
		);
	}

	addBodyPara(params.content.closingParagraph || '');

	const closingGreetingText =
		params.content.closingGreeting ?? "Wassalamu'alaikum Warahmatullahi Wabarakatuh";
	if (closingGreetingText.trim()) {
		children.push(
			new Paragraph({
				spacing: { after: 200 },
				indent: { left: bodyLeftTwip },
				children: [
					new TextRun({
						text: closingGreetingText,
						italics: true,
						size: 23,
						font: 'Times New Roman'
					})
				]
			})
		);
	}

	// Blok Pengesahan
	const makeSignerCell = (label: string, signer: SignerInfo | null, sigBuf: Buffer | null) =>
		new TableCell({
			borders: noBorders,
			children: [
				new Paragraph({
					alignment: AlignmentType.CENTER,
					children: [new TextRun({ text: label, size: 22, font: 'Times New Roman' })]
				}),
				sigBuf
					? new Paragraph({
							alignment: AlignmentType.CENTER,
							spacing: { before: 80, after: 80 },
							children: [
								new ImageRun({
									data: sigBuf,
									transformation: { width: 90, height: 45 },
									type: 'png'
								})
							]
						})
					: new Paragraph({ spacing: { before: 300, after: 300 }, children: [] }),
				new Paragraph({
					alignment: AlignmentType.CENTER,
					children: [
						new TextRun({
							text: formatName(signer),
							bold: true,
							underline: {},
							size: 22,
							font: 'Times New Roman'
						})
					]
				})
			]
		});

	const signerCells = [
		makeSignerCell(s1?.positionLabel || 'Ketua', s1, s1Sig),
		makeSignerCell(s2?.positionLabel || 'Sekretaris', s2, s2Sig)
	];
	if (params.content.signatureColumns === 3) {
		signerCells.push(makeSignerCell(params.content.signer3Label || 'Mengetahui,', s3, s3Sig));
	}

	children.push(
		new Table({
			width: { size: 100, type: WidthType.PERCENTAGE },
			rows: [new TableRow({ children: signerCells })]
		})
	);

	// Catatan
	if (params.content.showCatatan && params.content.catatanText?.trim()) {
		children.push(
			new Paragraph({
				spacing: { before: 240 },
				children: [
					new TextRun({
						text: 'Catatan:',
						bold: true,
						underline: {},
						size: 20,
						font: 'Times New Roman'
					})
				]
			}),
			...params.content.catatanText.split(/\r?\n/).map(
				(line) =>
					new Paragraph({
						children: parseInlineFormatting(line).map(
							(s) =>
								new TextRun({
									text: s.text,
									bold: s.bold,
									italics: s.italic,
									size: 20,
									font: 'Times New Roman'
								})
						)
					})
			)
		);
	}

	// Tembusan
	const tembusanItems = (params.content.tembusanList || []).filter((t) => t.trim());
	if (params.content.showTembusan && tembusanItems.length > 0) {
		children.push(
			new Paragraph({
				spacing: { before: 240 },
				children: [
					new TextRun({
						text: 'Tembusan:',
						bold: true,
						underline: {},
						size: 20,
						font: 'Times New Roman'
					})
				]
			})
		);
		tembusanItems.forEach((item, idx) => {
			children.push(
				new Paragraph({
					children: [
						new TextRun({ text: `${idx + 1}. ${item}`, size: 20, font: 'Times New Roman' })
					]
				})
			);
		});
	}

	const doc = new Document({
		sections: [
			{
				properties: {
					page: {
						size: {
							width: convertMillimetersToTwip(params.paperSize === 'F4' ? 215 : 210),
							height: convertMillimetersToTwip(params.paperSize === 'F4' ? 330 : 297)
						},
						margin: {
							top: convertMillimetersToTwip(15),
							bottom: convertMillimetersToTwip(20),
							left: convertMillimetersToTwip(25),
							right: convertMillimetersToTwip(20)
						}
					}
				},
				children
			}
		]
	});

	return Buffer.from(await Packer.toBuffer(doc));
}
