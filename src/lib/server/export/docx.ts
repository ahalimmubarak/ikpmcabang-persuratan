import QRCode from 'qrcode';
import {
	AlignmentType,
	BorderStyle,
	Document,
	ExternalHyperlink,
	ImageRun,
	Packer,
	Paragraph,
	Table,
	TableCell,
	TableRow,
	TextRun,
	VerticalAlign,
	WidthType,
	convertMillimetersToTwip
} from 'docx';
import { getFileRecordAndBuffer } from '../storage.js';
import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
import { parseInlineFormatting } from '#lib/utils/rich-text.js';
import { LETTER_TYPOGRAPHY, ptToDocxHalfPoint, resolveBodyFontSizePt, splitKopLines } from '#lib/letter/typography.js';
import type { ImageTransform, OutgoingContent, OrgInfo, SignerInfo } from '#lib/components/LetterPreview.svelte';

interface LoadedImg {
	buffer: Buffer;
	type: 'png' | 'jpg';
}

async function loadImgBuffer(fileId: number | null | undefined): Promise<LoadedImg | null> {
	if (!fileId) return null;
	const res = await getFileRecordAndBuffer(fileId);
	if (!res) return null;
	if (res.record.mimeType === 'image/png') return { buffer: res.buffer, type: 'png' };
	if (res.record.mimeType === 'image/jpeg') return { buffer: res.buffer, type: 'jpg' };
	return null;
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
	verificationUrl?: string;
	content: OutgoingContent;
}): Promise<Buffer> {
	const bodyPt = resolveBodyFontSizePt(params.org?.bodyFontSizePt);
	const bodySize = ptToDocxHalfPoint(bodyPt);
	const tembusanSize = ptToDocxHalfPoint(LETTER_TYPOGRAPHY.tembusanPt);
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
	const websiteRaw = params.org?.website?.trim() || '';
	const websiteHref = websiteRaw
		? websiteRaw.startsWith('http://') || websiteRaw.startsWith('https://')
			? websiteRaw
			: `https://${websiteRaw}`
		: '';
	const kopAddrSize = ptToDocxHalfPoint(LETTER_TYPOGRAPHY.kopAddressPt);

	children.push(
		new Table({
			width: { size: 100, type: WidthType.PERCENTAGE },
			rows: [
				new TableRow({
					children: [
						new TableCell({
							width: { size: 18, type: WidthType.PERCENTAGE },
							verticalAlign: VerticalAlign.CENTER,
							borders: noBorders,
							children: logoBuf
								? [
										new Paragraph({
											children: [
												new ImageRun({
													data: logoBuf.buffer,
													transformation: { width: 105, height: 105 },
													type: logoBuf.type
												})
											]
										})
									]
								: [new Paragraph('')]
						}),
						new TableCell({
							width: { size: 82, type: WidthType.PERCENTAGE },
							verticalAlign: VerticalAlign.CENTER,
							borders: noBorders,
							children: [
								...splitKopLines(params.org?.institutionName || 'NAMA LEMBAGA').map(
									(line) =>
										new Paragraph({
											alignment: AlignmentType.CENTER,
											children: [
												new TextRun({
													text: line.toUpperCase(),
													bold: true,
													size: ptToDocxHalfPoint(LETTER_TYPOGRAPHY.kopInstitutionPt),
													font: 'Times New Roman'
												})
											]
										})
								),
								...(params.org?.subInstitutionName
									? splitKopLines(params.org.subInstitutionName).map(
											(line) =>
												new Paragraph({
													alignment: AlignmentType.CENTER,
													children: [
														new TextRun({
															text: line.toUpperCase(),
															bold: true,
															size: ptToDocxHalfPoint(LETTER_TYPOGRAPHY.kopSubInstitutionPt),
															font: 'Times New Roman'
														})
													]
												})
										)
									: [])
							]
						})
					]
				})
			]
		})
	);

	const addrLines = splitKopLines(params.org?.address || '');
	const addrArr = addrLines.length > 0 ? addrLines : [''];

	children.push(
		...addrArr.map((line, idx) => {
			const isLast = idx === addrArr.length - 1;
			return new Paragraph({
				alignment: AlignmentType.CENTER,
				spacing: {
					before: idx === 0 ? 90 : 0,
					after: isLast ? 60 : 0
				},
				children: [
					new TextRun({
						text: line,
						size: kopAddrSize,
						color: '333333',
						font: 'Times New Roman'
					}),
					...(isLast && params.org?.phone
						? [
								new TextRun({
									text: ` | Telp: ${params.org.phone}`,
									size: kopAddrSize,
									color: '333333',
									font: 'Times New Roman'
								})
							]
						: []),
					...(isLast && params.org?.email
						? [
								new TextRun({
									text: ` | Email: ${params.org.email}`,
									size: kopAddrSize,
									color: '333333',
									font: 'Times New Roman'
								})
							]
						: []),
					...(isLast && websiteRaw
						? [
								new TextRun({
									text: ' | ',
									size: kopAddrSize,
									color: '333333',
									font: 'Times New Roman'
								}),
								new ExternalHyperlink({
									link: websiteHref,
									children: [
										new TextRun({
											text: websiteRaw,
											size: kopAddrSize,
											color: '0000EE',
											underline: {},
											font: 'Times New Roman'
										})
									]
								})
							]
						: [])
				]
			});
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

	// Meta & Tanggal Ganda (kolom label+titik dua = 18mm agar sejajar dengan Tujuan & Isi Surat)
	const metaRow = (label: string, value: string, boldValue = false) =>
		new TableRow({
			children: [
				new TableCell({
					width: { size: convertMillimetersToTwip(15), type: WidthType.DXA },
					borders: noBorders,
					children: [new Paragraph({ children: [new TextRun({ text: label, size: bodySize, font: 'Arial' })] })]
				}),
				new TableCell({
					width: { size: convertMillimetersToTwip(3), type: WidthType.DXA },
					borders: noBorders,
					children: [new Paragraph({ children: [new TextRun({ text: ':', size: bodySize, font: 'Arial' })] })]
				}),
				new TableCell({
					borders: noBorders,
					children: (splitKopLines(value).length > 0 ? splitKopLines(value) : ['']).map(
						(line) =>
							new Paragraph({
								children: [new TextRun({ text: line, bold: boldValue, size: bodySize, font: 'Arial' })]
							})
					)
				})
			]
		});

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
								new Table({
									width: { size: 100, type: WidthType.PERCENTAGE },
									rows: [
										metaRow('Nomor', params.letterNumber || '(Draf)'),
										metaRow('Lamp.', params.attachment || '-'),
										metaRow('Perihal', params.subject, true)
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
										new TextRun({ text: 'Jambi, ', size: bodySize, font: 'Arial' }),
										new TextRun({
											text: dualDate.hijri,
											underline: {},
											size: bodySize,
											font: 'Arial'
										})
									]
								}),
								new Paragraph({
									alignment: AlignmentType.RIGHT,
									children: [
										new TextRun({ text: dualDate.masehi, size: bodySize, font: 'Arial' })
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
			children: [new TextRun({ text: 'Kepada Yth.', size: bodySize, font: 'Arial' })]
		}),
		...(splitKopLines(params.content.recipientName || '................................').length > 0
			? splitKopLines(params.content.recipientName || '................................')
			: ['................................']
		).map(
			(line) =>
				new Paragraph({
					indent: { left: bodyLeftTwip },
					children: [
						new TextRun({
							text: line,
							bold: true,
							size: bodySize,
							font: 'Arial'
						})
					]
				})
		),
		...(params.content.recipientPlace
			? [
					new Paragraph({
						indent: { left: bodyLeftTwip },
						children: [
							new TextRun({
								text: 'di',
								size: bodySize,
								font: 'Arial'
							})
						]
					}),
					new Paragraph({
						spacing: { after: 200 },
						indent: { left: bodyLeftTwip + convertMillimetersToTwip(10) },
						children: [
							new TextRun({
								text: params.content.recipientPlace,
								size: bodySize,
								font: 'Arial'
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
					size: bodySize,
					font: 'Arial'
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
					size: bodySize,
					font: 'Arial'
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
				'Hari/Tanggal',
				params.content.eventDate ? formatHariTanggalIndonesia(params.content.eventDate) : '-'
			],
			['Waktu', params.content.eventTime || '-'],
			['Tempat', params.content.eventLocation || '-'],
			['Acara', params.content.eventName || '-']
		];
		children.push(
			new Table({
				width: { size: 90, type: WidthType.PERCENTAGE },
				indent: {
					size: bodyLeftTwip + (params.content.useFirstLineIndent ? convertMillimetersToTwip(12.5) : 0),
					type: WidthType.DXA
				},
				rows: eventRows.map(
					([k, v]) =>
						new TableRow({
							children: [
								new TableCell({
									width: { size: 28, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: k, size: bodySize, font: 'Arial' })]
										})
									]
								}),
								new TableCell({
									width: { size: 5, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: ':', size: bodySize, font: 'Arial' })]
										})
									]
								}),
								new TableCell({
									width: { size: 67, type: WidthType.PERCENTAGE },
									borders: noBorders,
									children: [
										new Paragraph({
											children: [new TextRun({ text: v, size: bodySize, font: 'Arial' })]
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
						size: bodySize,
						font: 'Arial'
					})
				]
			})
		);
	}

	// Blok Pengesahan
	const makeSignerCell = (
		label: string,
		signer: SignerInfo | null,
		sigBuf: LoadedImg | null,
		sigTransform?: ImageTransform,
		showPositionBelow = false
	) => {
		const sc = sigTransform?.scale || 1;
		return new TableCell({
			borders: noBorders,
			children: [
				new Paragraph({
					alignment: AlignmentType.CENTER,
					children: [new TextRun({ text: label, size: bodySize, font: 'Arial' })]
				}),
				sigBuf
					? new Paragraph({
							alignment: AlignmentType.CENTER,
							spacing: { before: 80, after: 80 },
							children: [
								new ImageRun({
									data: sigBuf.buffer,
									transformation: {
										width: Math.round(90 * sc),
										height: Math.round(45 * sc)
									},
									type: sigBuf.type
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
							size: bodySize,
							font: 'Arial'
						})
					]
				}),
				...(showPositionBelow && signer?.positionLabel
					? [
							new Paragraph({
								alignment: AlignmentType.CENTER,
								children: [new TextRun({ text: signer.positionLabel, size: bodySize, font: 'Arial' })]
							})
						]
					: [])
			]
		});
	};

	const signerCells = [
		makeSignerCell(s1?.positionLabel || 'Ketua', s1, s1Sig, params.content.sig1Transform),
		makeSignerCell(s2?.positionLabel || 'Sekretaris', s2, s2Sig, params.content.sig2Transform)
	];

	children.push(
		new Table({
			width: { size: 100, type: WidthType.PERCENTAGE },
			rows: [new TableRow({ children: signerCells })]
		})
	);

	if (params.content.signatureColumns === 3) {
		children.push(
			new Table({
				width: { size: 100, type: WidthType.PERCENTAGE },
				rows: [
					new TableRow({
						children: [
							new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, borders: noBorders, children: [new Paragraph('')] }),
							makeSignerCell(
								params.content.signer3Label || 'Mengetahui,',
								s3,
								s3Sig,
								params.content.sig3Transform,
								true
							),
							new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, borders: noBorders, children: [new Paragraph('')] })
						]
					})
				]
			})
		);
	}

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
						size: tembusanSize,
						font: 'Arial'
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
									size: tembusanSize,
									font: 'Arial'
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
						size: tembusanSize,
						font: 'Arial'
					})
				]
			})
		);
		tembusanItems.forEach((item, idx) => {
			children.push(
				new Paragraph({
					children: [
						new TextRun({ text: `${idx + 1}. ${item}`, size: tembusanSize, font: 'Arial' })
					]
				})
			);
		});
	}

	// QR Code Verifikasi Keaslian (Kanan Bawah)
	if (params.verificationUrl && params.content.showQrCode !== false) {
		const qrBuffer = await QRCode.toBuffer(params.verificationUrl, { width: 140, margin: 1 });
		children.push(
			new Table({
				width: { size: 100, type: WidthType.PERCENTAGE },
				rows: [
					new TableRow({
						children: [
							new TableCell({
								width: { size: 82, type: WidthType.PERCENTAGE },
								verticalAlign: VerticalAlign.CENTER,
								borders: noBorders,
								children: [
									new Paragraph({
										alignment: AlignmentType.RIGHT,
										children: [
											new TextRun({
												text: 'Keaslian surat dapat diverifikasi melalui QR Code ini.',
												size: 16,
												color: '333333',
												font: 'Arial'
											})
										]
									})
								]
							}),
							new TableCell({
								width: { size: 18, type: WidthType.PERCENTAGE },
								verticalAlign: VerticalAlign.CENTER,
								borders: noBorders,
								children: [
									new Paragraph({
										alignment: AlignmentType.RIGHT,
										children: [
											new ExternalHyperlink({
												link: params.verificationUrl,
												children: [
													new ImageRun({
														data: qrBuffer,
														transformation: { width: 52, height: 52 },
														type: 'png'
													})
												]
											})
										]
									})
								]
							})
						]
					})
				]
			})
		);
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
							top: convertMillimetersToTwip(10),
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
