<script lang="ts">
	import QRCode from 'qrcode';
	import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
	import { parseInlineFormatting } from '#lib/utils/rich-text.js';
	import { LETTER_TYPOGRAPHY, resolveBodyFontSizePt, splitKopLines } from '#lib/letter/typography.js';

	export interface ImageTransform {
		offsetX: number;
		offsetY: number;
		scale: number;
		rotate: number;
	}

	export interface OutgoingContent {
		recipientName: string;
		recipientPlace: string;
		openingGreeting: string;
		openingParagraph: string;
		bodyParagraphs: string[];
		closingParagraph: string;
		closingGreeting?: string;
		useFirstLineIndent: boolean;
		hasEventDetails: boolean;
		eventDate: string;
		eventTime: string;
		eventLocation: string;
		eventName: string;
		signatureColumns: 2 | 3;
		signer1Id: number | null;
		signer2Id: number | null;
		signer3Id: number | null;
		signer3Label: string;
		showSignatureImages: boolean;
		sig1Transform?: ImageTransform;
		sig2Transform?: ImageTransform;
		sig3Transform?: ImageTransform;
		showStamp: boolean;
		stampOffsetX: number;
		stampOffsetY: number;
		stampScale: number;
		stampRotate?: number;
		showCatatan?: boolean;
		catatanText?: string;
		showTembusan: boolean;
		tembusanList: string[];
		showQrCode?: boolean;
	}

	export interface SignerInfo {
		id: number;
		name: string;
		title: string;
		positionLabel: string;
		signatureFileId: number | null;
	}

	export interface OrgInfo {
		institutionName: string;
		subInstitutionName: string;
		institutionCode: string;
		address: string;
		email: string;
		website: string;
		phone: string;
		logoFileId: number | null;
		stampFileId: number | null;
		kopVariant: string;
		bodyFontSizePt?: string;
	}

	let {
		org,
		signers,
		letterNumber,
		dateMasehi,
		hijriOffset = 0,
		attachment = '-',
		subject = '',
		paperSize = 'A4',
		verificationUrl = '',
		content
	}: {
		org: OrgInfo | null;
		signers: SignerInfo[];
		letterNumber: string;
		dateMasehi: string;
		hijriOffset?: number;
		attachment?: string;
		subject?: string;
		paperSize?: 'A4' | 'F4';
		verificationUrl?: string;
		content: OutgoingContent;
	} = $props();

	let qrDataUrl = $state('');
	$effect(() => {
		if (!verificationUrl || content.showQrCode === false) {
			qrDataUrl = '';
			return;
		}
		QRCode.toDataURL(verificationUrl, { width: 140, margin: 1 })
			.then((url) => {
				qrDataUrl = url;
			})
			.catch(() => {
				qrDataUrl = '';
			});
	});

	const dualDate = $derived(formatDualDate(dateMasehi, hijriOffset));
	const bodyPt = $derived(resolveBodyFontSizePt(org?.bodyFontSizePt));
	const addrLines = $derived(splitKopLines(org?.address || 'Alamat Sekretariat'));
	const signer1 = $derived(signers.find((s) => s.id === content.signer1Id) ?? null);
	const signer2 = $derived(signers.find((s) => s.id === content.signer2Id) ?? null);
	const signer3 = $derived(signers.find((s) => s.id === content.signer3Id) ?? null);

	function formatSignerFullName(s: SignerInfo | null): string {
		if (!s) return '................................';
		return s.title ? `${s.name}, ${s.title}` : s.name;
	}

	const websiteHref = $derived(
		org?.website
			? org.website.startsWith('http://') || org.website.startsWith('https://')
				? org.website
				: `https://${org.website}`
			: ''
	);
</script>

<!-- Pratinjau Kertas A4 (210x297mm) / F4 (215x330mm), Margin: atas 15mm, bawah 20mm, kiri 25mm, kanan 20mm -->
<div class="bg-slate-200 p-4 rounded-xl overflow-auto border border-slate-300">
	<div
		id="letter-paper-preview"
		class="mx-auto bg-white text-black shadow-md box-border"
		style="
			width: {paperSize === 'F4' ? '215mm' : '210mm'};
			min-height: {paperSize === 'F4' ? '330mm' : '297mm'};
			padding: 10mm 20mm 20mm 25mm;
			font-family: Arial, Arimo, 'Liberation Sans', sans-serif;
			font-size: {bodyPt}pt;
			line-height: {LETTER_TYPOGRAPHY.bodyLineHeight};
			color: {LETTER_TYPOGRAPHY.colorBlack};
		"
	>
		<!-- KOP SURAT (tetap serif) -->
		<header style="font-family: 'Times New Roman', Tinos, Georgia, serif;">
			<!-- Baris Logo + Kop & Sub-Lembaga (logo center vertikal dengan kop & sub-lembaga) -->
			<div class="relative py-1">
				{#if org?.logoFileId}
					<img
						src="/api/files/{org.logoFileId}"
						alt="Logo"
						class="h-32 w-32 object-contain absolute left-0 top-1/2 -translate-y-1/2 {org?.kopVariant === 'bw' ? 'grayscale contrast-125' : ''}"
					/>
				{:else}
					<div class="h-32 w-32 border border-dashed border-slate-400 flex items-center justify-center text-[9pt] text-slate-400 absolute left-0 top-1/2 -translate-y-1/2">
						Logo
					</div>
				{/if}

				<div class="w-full text-center" style="line-height: {LETTER_TYPOGRAPHY.kopLineHeight};">
					<div class="font-bold uppercase tracking-wide pl-24" style="font-size: {LETTER_TYPOGRAPHY.kopInstitutionPt}pt;">
						{#each splitKopLines(org?.institutionName || 'NAMA LEMBAGA') as line}
							<div>{line}</div>
						{/each}
					</div>
					{#if org?.subInstitutionName}
						<div class="font-bold uppercase mt-0.5 pl-24" style="font-size: {LETTER_TYPOGRAPHY.kopSubInstitutionPt}pt;">
							{#each splitKopLines(org.subInstitutionName) as line}
								<div>{line}</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- Alamat & Kontak 8.5pt, pepet ~6px ke sub-lembaga, dukung <br> atau otomatis turun ke 2 baris bila mentok -->
			<div
				class="w-full text-center mt-[6px]"
				style="font-size: {LETTER_TYPOGRAPHY.kopAddressPt}pt; line-height: {LETTER_TYPOGRAPHY.kopAddressLineHeight}; color: {LETTER_TYPOGRAPHY.colorMuted};"
			>
				{#each addrLines as line, idx}
					<div>
						<span>{line}</span>
						{#if idx === addrLines.length - 1}
							{#if org?.phone}<span> | Telp: {org.phone}</span>{/if}
							{#if org?.email}<span> | Email: {org.email}</span>{/if}
							{#if org?.website}
								<span> | </span>
								<a
									href={websiteHref}
									target="_blank"
									rel="noopener noreferrer"
									class="underline"
									style="color: {LETTER_TYPOGRAPHY.colorLink};"
								>
									{org.website}
								</a>
							{/if}
						{/if}
					</div>
				{/each}
			</div>

			<!-- Garis ganda pepet ~4px ke alamat/kontak: tebal 2px, jarak 2px, tipis 0.75px -->
			<div class="mt-[4px]">
				<div style="border-top: 2px solid #000000;"></div>
				<div style="height: 2px;"></div>
				<div style="border-top: 0.75px solid #000000;"></div>
			</div>
		</header>

		<!-- META SURAT & TANGGAL GANDA -->
		<div class="mt-4 flex justify-between items-start gap-4" style="font-size: {bodyPt}pt;">
			<table class="border-collapse">
				<tbody>
					<tr>
						<td class="w-14 align-top">Nomor</td>
						<td class="w-4 align-top">:</td>
						<td class="font-medium">{letterNumber || '[Otomatis saat disimpan]'}</td>
					</tr>
					<tr>
						<td class="w-14 align-top">Lamp.</td>
						<td class="w-4 align-top">:</td>
						<td>{attachment || '-'}</td>
					</tr>
					<tr>
						<td class="w-14 align-top">Perihal</td>
						<td class="w-4 align-top">:</td>
						<td class="font-bold">
							{#each splitKopLines(subject || '(Perihal surat)') as line, idx}
								{#if idx > 0}<br />{/if}{line}
							{/each}
						</td>
					</tr>
				</tbody>
			</table>

			<div class="text-right shrink-0">
				<div>Jambi, <span class="underline">{dualDate.hijri}</span></div>
				<div>{dualDate.masehi}</div>
			</div>
		</div>

		<!-- TUJUAN & ISI SURAT (sejajar dengan kolom nilai Nomor/Lamp/Hal seperti pedoman gambar) -->
		<div class="ml-[4.5rem]">
			<!-- TUJUAN SURAT -->
			<div class="mt-5">
				<div>Kepada Yth.</div>
				<div class="font-bold">
					{#each splitKopLines(content.recipientName || '................................') as line, idx}
						{#if idx > 0}<br />{/if}{line}
					{/each}
				</div>
				{#if content.recipientPlace}
					<div>di</div>
					<div class="pl-8">{content.recipientPlace}</div>
				{/if}
			</div>

			<!-- SALAM PEMBUKA (ITALIC) & ISI -->
			<div class="mt-4 space-y-3">
				<p class="italic">{content.openingGreeting || "Assalamu'alaikum Warahmatullahi Wabarakatuh"}</p>

				{#if content.openingParagraph}
					<p
						class="text-justify"
						style={content.useFirstLineIndent ? 'text-indent: 1.25cm;' : ''}
					>
						{#each parseInlineFormatting(content.openingParagraph) as seg}
							{#if seg.bold && seg.italic}<strong><em>{seg.text}</em></strong>{:else if seg.bold}<strong>{seg.text}</strong>{:else if seg.italic}<em>{seg.text}</em>{:else}{seg.text}{/if}
						{/each}
					</p>
				{/if}

				{#each content.bodyParagraphs as para}
					{#if para.trim()}
						<p
							class="text-justify"
							style={content.useFirstLineIndent ? 'text-indent: 1.25cm;' : ''}
						>
							{#each parseInlineFormatting(para) as seg}
								{#if seg.bold && seg.italic}<strong><em>{seg.text}</em></strong>{:else if seg.bold}<strong>{seg.text}</strong>{:else if seg.italic}<em>{seg.text}</em>{:else}{seg.text}{/if}
							{/each}
						</p>
					{/if}
				{/each}

				<!-- DETAIL ACARA (margin kiri mengikuti Indent baris pertama) -->
				{#if content.hasEventDetails}
					<table
						class="border-collapse my-2"
						style="margin-left: {content.useFirstLineIndent ? '1.25cm' : '0'};"
					>
						<tbody>
							<tr>
								<td class="w-32 py-0.5 align-top">Hari/Tanggal</td>
								<td class="w-4 align-top">:</td>
								<td>{content.eventDate ? formatHariTanggalIndonesia(content.eventDate) : '-'}</td>
							</tr>
							<tr>
								<td class="py-0.5 align-top">Waktu</td>
								<td class="align-top">:</td>
								<td>{content.eventTime || '-'}</td>
							</tr>
							<tr>
								<td class="py-0.5 align-top">Tempat</td>
								<td class="align-top">:</td>
								<td>{content.eventLocation || '-'}</td>
							</tr>
							<tr>
								<td class="py-0.5 align-top">Acara</td>
								<td class="align-top">:</td>
								<td>{content.eventName || '-'}</td>
							</tr>
						</tbody>
					</table>
				{/if}

				{#if content.closingParagraph}
					<p
						class="text-justify"
						style={content.useFirstLineIndent ? 'text-indent: 1.25cm;' : ''}
					>
						{#each parseInlineFormatting(content.closingParagraph) as seg}
							{#if seg.bold && seg.italic}<strong><em>{seg.text}</em></strong>{:else if seg.bold}<strong>{seg.text}</strong>{:else if seg.italic}<em>{seg.text}</em>{:else}{seg.text}{/if}
						{/each}
					</p>
				{/if}

				{#if content.closingGreeting !== ''}
					<p class="italic">
						{content.closingGreeting ?? "Wassalamu'alaikum Warahmatullahi Wabarakatuh"}
					</p>
				{/if}
			</div>
		</div>

		<!-- BLOK PENGESAHAN: 2 kolom (Ketua kiri, Sekretaris kanan); jika 3 kolom, baris bawah tengah "Mengetahui" -->
		<div class="mt-8 relative">
			<div class="grid grid-cols-2 gap-6 text-center">
				<!-- Kolom 1: Ketua -->
				<div class="relative">
					<div class="relative z-20 min-h-[1.5em]">{signer1?.positionLabel || 'Ketua'}</div>
					<div class="h-20 relative flex items-center justify-center">
						{#if content.showStamp && org?.stampFileId}
							<img
								src="/api/files/{org.stampFileId}"
								alt="Stempel"
								class="absolute z-0 pointer-events-none opacity-80"
								style="
									height: {72 * (content.stampScale || 1)}px;
									transform: translate({content.stampOffsetX || 0}px, {content.stampOffsetY || 0}px) rotate({content.stampRotate || 0}deg);
								"
							/>
						{/if}
						{#if content.showSignatureImages && signer1?.signatureFileId}
							{@const t1 = content.sig1Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }}
							<img
								src="/api/files/{signer1.signatureFileId}"
								alt="TTD 1"
								class="object-contain relative z-10 pointer-events-none"
								style="
									height: {64 * (t1.scale || 1)}px;
									transform: translate({t1.offsetX || 0}px, {t1.offsetY || 0}px) rotate({t1.rotate || 0}deg);
								"
							/>
						{/if}
					</div>
					<div class="relative z-20 font-bold underline">{formatSignerFullName(signer1)}</div>
				</div>

				<!-- Kolom 2: Sekretaris -->
				<div class="relative">
					<div class="relative z-20 min-h-[1.5em]">{signer2?.positionLabel || 'Sekretaris'}</div>
					<div class="h-20 relative flex items-center justify-center">
						{#if content.showSignatureImages && signer2?.signatureFileId}
							{@const t2 = content.sig2Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }}
							<img
								src="/api/files/{signer2.signatureFileId}"
								alt="TTD 2"
								class="object-contain relative z-10 pointer-events-none"
								style="
									height: {64 * (t2.scale || 1)}px;
									transform: translate({t2.offsetX || 0}px, {t2.offsetY || 0}px) rotate({t2.rotate || 0}deg);
								"
							/>
						{/if}
					</div>
					<div class="relative z-20 font-bold underline">{formatSignerFullName(signer2)}</div>
				</div>
			</div>

			<!-- Baris Bawah Tengah (jika 3 kolom): Mengetahui -->
			{#if content.signatureColumns === 3}
				<div class="mt-6 flex justify-center text-center">
					<div class="relative w-1/2">
						<div class="relative z-20 min-h-[1.5em]">{content.signer3Label || 'Mengetahui,'}</div>
						<div class="h-20 relative flex items-center justify-center">
							{#if content.showSignatureImages && signer3?.signatureFileId}
								{@const t3 = content.sig3Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }}
								<img
									src="/api/files/{signer3.signatureFileId}"
									alt="TTD 3"
									class="object-contain relative z-10 pointer-events-none"
									style="
										height: {64 * (t3.scale || 1)}px;
										transform: translate({t3.offsetX || 0}px, {t3.offsetY || 0}px) rotate({t3.rotate || 0}deg);
									"
								/>
							{/if}
						</div>
						<div class="relative z-20 font-bold underline">{formatSignerFullName(signer3)}</div>
						{#if signer3?.positionLabel}
							<div class="relative z-20">{signer3.positionLabel}</div>
						{/if}
					</div>
				</div>
			{/if}
		</div>

		<!-- CATATAN -->
		{#if content.showCatatan && content.catatanText?.trim()}
			<div class="mt-8" style="font-size: {LETTER_TYPOGRAPHY.tembusanPt}pt; color: {LETTER_TYPOGRAPHY.colorMuted};">
				<div class="font-bold underline">Catatan:</div>
				<div class="mt-1 whitespace-pre-line">
					{#each parseInlineFormatting(content.catatanText) as seg}
						{#if seg.bold && seg.italic}<strong><em>{seg.text}</em></strong>{:else if seg.bold}<strong>{seg.text}</strong>{:else if seg.italic}<em>{seg.text}</em>{:else}{seg.text}{/if}
					{/each}
				</div>
			</div>
		{/if}

		<!-- TEMBUSAN -->
		{#if content.showTembusan && content.tembusanList.filter((t) => t.trim()).length > 0}
			<div class="{content.showCatatan && content.catatanText?.trim() ? 'mt-4' : 'mt-8'}" style="font-size: {LETTER_TYPOGRAPHY.tembusanPt}pt; color: {LETTER_TYPOGRAPHY.colorMuted};">
				<div class="font-bold underline">Tembusan:</div>
				<ol class="list-decimal ml-5 mt-1">
					{#each content.tembusanList.filter((t) => t.trim()) as item}
						<li>{item}</li>
					{/each}
				</ol>
			</div>
		{/if}

		<!-- QR CODE VERIFIKASI KEASLIAN (KANAN BAWAH) -->
		{#if content.showQrCode !== false}
			<div class="mt-8 flex justify-end items-center gap-2.5">
				<div class="text-right leading-tight" style="font-size: 8pt; color: {LETTER_TYPOGRAPHY.colorMuted};">
					<div>Keaslian surat dapat diverifikasi</div>
					<div>melalui QR Code ini.</div>
				</div>
				{#if qrDataUrl}
					{#if verificationUrl}
						<a
							href={verificationUrl}
							target="_blank"
							rel="noopener noreferrer"
							title="Buka halaman verifikasi keaslian surat"
							class="inline-block"
						>
							<img src={qrDataUrl} alt="QR Verifikasi Surat" class="h-14 w-14 border border-slate-200 p-0.5 bg-white" />
						</a>
					{:else}
						<img src={qrDataUrl} alt="QR Verifikasi Surat" class="h-14 w-14 border border-slate-200 p-0.5 bg-white" />
					{/if}
				{:else}
					<div class="h-14 w-14 border border-dashed border-slate-300 flex items-center justify-center text-[7pt] text-slate-400 text-center leading-tight">
						QR<br/>Final
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>
