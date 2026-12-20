import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';

export type PdfQrStampMode = 'all' | 'last' | 'none';

/**
 * Menempelkan QR code verifikasi beserta keterangan singkat pada halaman PDF hasil scan.
 * Hanya untuk dokumen PDF; ukuran ringkas di pojok kanan bawah dengan latar putih.
 */
export async function stampQrOnPdf(
	pdfBuffer: Buffer,
	verificationUrl: string,
	mode: PdfQrStampMode
): Promise<Buffer> {
	if (mode === 'none' || !verificationUrl) {
		return pdfBuffer;
	}

	let pdfDoc: PDFDocument;
	try {
		pdfDoc = await PDFDocument.load(pdfBuffer);
	} catch {
		throw new Error(
			'File PDF terenkripsi atau tidak dapat diproses untuk QR code. Pilih opsi "Tanpa QR" untuk menyimpan file asli.'
		);
	}

	const pages = pdfDoc.getPages();
	if (pages.length === 0) {
		return pdfBuffer;
	}

	const qrPngBuffer = await QRCode.toBuffer(verificationUrl, {
		type: 'png',
		width: 240,
		margin: 1,
		errorCorrectionLevel: 'M'
	});
	const qrImage = await pdfDoc.embedPng(qrPngBuffer);
	const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

	const targetPages = mode === 'last' ? [pages[pages.length - 1]] : pages;
	const qrSize = 40; // ~14 mm
	const margin = 20; // ~7 mm dari tepi kertas
	const pad = 4;
	const gap = 6;
	const fontSize = 7.5;
	const line1 = 'Keaslian surat dapat diverifikasi';
	const line2 = 'melalui QR Code ini.';
	const line1Width = font.widthOfTextAtSize(line1, fontSize);
	const line2Width = font.widthOfTextAtSize(line2, fontSize);
	const textWidth = Math.max(line1Width, line2Width);
	const boxWidth = pad + textWidth + gap + qrSize + pad;
	const boxHeight = qrSize + pad * 2;

	for (const page of targetPages) {
		const { width } = page.getSize();
		const boxX = Math.max(8, width - margin - boxWidth);
		const boxY = margin;
		const qrX = boxX + pad + textWidth + gap;
		const qrY = boxY + pad;
		const textRightEdge = qrX - gap;

		page.drawRectangle({
			x: boxX,
			y: boxY,
			width: boxWidth,
			height: boxHeight,
			color: rgb(1, 1, 1),
			borderColor: rgb(0.85, 0.87, 0.9),
			borderWidth: 0.5
		});

		page.drawText(line1, {
			x: textRightEdge - line1Width,
			y: boxY + boxHeight / 2 + 2,
			size: fontSize,
			font,
			color: rgb(0.25, 0.25, 0.25)
		});

		page.drawText(line2, {
			x: textRightEdge - line2Width,
			y: boxY + boxHeight / 2 - 8,
			size: fontSize,
			font,
			color: rgb(0.25, 0.25, 0.25)
		});

		page.drawImage(qrImage, {
			x: qrX,
			y: qrY,
			width: qrSize,
			height: qrSize
		});

		const linkAnnot = pdfDoc.context.obj({
			Type: 'Annot',
			Subtype: 'Link',
			Rect: [boxX, boxY, boxX + boxWidth, boxY + boxHeight],
			Border: [0, 0, 0],
			A: {
				Type: 'Action',
				S: 'URI',
				URI: PDFString.of(verificationUrl)
			}
		});
		const linkAnnotRef = pdfDoc.context.register(linkAnnot);
		page.node.addAnnot(linkAnnotRef);
	}

	const modifiedBytes = await pdfDoc.save();
	return Buffer.from(modifiedBytes);
}
