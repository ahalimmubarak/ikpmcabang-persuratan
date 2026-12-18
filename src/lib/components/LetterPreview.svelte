<script lang="ts">
	import { formatDualDate, formatHariTanggalIndonesia } from '#lib/utils/date.js';
	import { parseInlineFormatting } from '#lib/utils/rich-text.js';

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
		showStamp: boolean;
		stampOffsetX: number;
		stampOffsetY: number;
		stampScale: number;
		stampRotate?: number;
		showCatatan?: boolean;
		catatanText?: string;
		showTembusan: boolean;
		tembusanList: string[];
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
		content: OutgoingContent;
	} = $props();

	const dualDate = $derived(formatDualDate(dateMasehi, hijriOffset));
	const signer1 = $derived(signers.find((s) => s.id === content.signer1Id) ?? null);
	const signer2 = $derived(signers.find((s) => s.id === content.signer2Id) ?? null);
	const signer3 = $derived(signers.find((s) => s.id === content.signer3Id) ?? null);

	function formatSignerFullName(s: SignerInfo | null): string {
		if (!s) return '................................';
		return s.title ? `${s.name}, ${s.title}` : s.name;
	}
</script>

<!-- Pratinjau Kertas A4 (210x297mm) / F4 (215x330mm), Margin: atas 15mm, bawah 20mm, kiri 25mm, kanan 20mm -->
<div class="bg-slate-200 p-4 rounded-xl overflow-auto border border-slate-300">
	<div
		class="mx-auto bg-white text-black shadow-md box-border"
		style="
			width: {paperSize === 'F4' ? '215mm' : '210mm'};
			min-height: {paperSize === 'F4' ? '330mm' : '297mm'};
			padding: 15mm 20mm 20mm 25mm;
			font-family: 'Times New Roman', Tinos, Georgia, serif;
			font-size: 11.5pt;
			line-height: 1.5;
			color: #000000;
		"
	>
		<!-- KOP SURAT -->
		<header class="pb-1">
			<div class="flex items-center gap-4">
				{#if org?.logoFileId}
					<img
						src="/api/files/{org.logoFileId}"
						alt="Logo"
						class="h-24 w-24 object-contain shrink-0 {org?.kopVariant === 'bw' ? 'grayscale contrast-125' : ''}"
					/>
				{:else}
					<div class="h-24 w-24 border border-dashed border-slate-400 flex items-center justify-center text-[9pt] text-slate-400 shrink-0">
						Logo
					</div>
				{/if}

				<div class="flex-1 text-center leading-tight">
					<div class="font-bold uppercase text-[13pt] tracking-wide">
						{org?.institutionName || 'NAMA LEMBAGA'}
					</div>
					{#if org?.subInstitutionName}
						<div class="font-bold uppercase text-[12pt] mt-0.5">
							{org.subInstitutionName}
						</div>
					{/if}
					<div class="text-[9.5pt] mt-1">
						{org?.address || 'Alamat Sekretariat'}
					</div>
					<div class="text-[9pt]">
						{#if org?.phone}Telp: {org.phone}{/if}
						{#if org?.email} {org?.phone ? ' | ' : ''}Email: {org.email}{/if}
						{#if org?.website} {org?.phone || org?.email ? ' | ' : ''}{org.website}{/if}
					</div>
				</div>
			</div>

			<!-- Garis ganda: tebal 2px, jarak 2px, tipis 0.75px -->
			<div class="mt-2">
				<div style="border-top: 2px solid #000000;"></div>
				<div style="height: 2px;"></div>
				<div style="border-top: 0.75px solid #000000;"></div>
			</div>
		</header>

		<!-- META SURAT & TANGGAL GANDA -->
		<div class="mt-4 flex justify-between items-start gap-4 text-[11pt]">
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
						<td class="w-14 align-top">Hal</td>
						<td class="w-4 align-top">:</td>
						<td class="font-bold">{subject || '(Perihal surat)'}</td>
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
				<div class="font-bold">{content.recipientName || '................................'}</div>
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

				<!-- DETAIL ACARA -->
				{#if content.hasEventDetails}
					<table class="border-collapse ml-6 my-2">
						<tbody>
							<tr>
								<td class="w-32 py-0.5 align-top">Hari / Tanggal</td>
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
								<td class="font-medium">{content.eventName || '-'}</td>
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

		<!-- BLOK PENGESAHAN (2 atau 3 KOLOM): Stempel paling bawah (z-0) -> TTD (z-10) -> Teks paling atas (z-20) -->
		<div class="mt-8 relative">
			<div class="grid {content.signatureColumns === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-6 text-center">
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
							<img
								src="/api/files/{signer1.signatureFileId}"
								alt="TTD 1"
								class="max-h-16 object-contain relative z-10"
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
							<img
								src="/api/files/{signer2.signatureFileId}"
								alt="TTD 2"
								class="max-h-16 object-contain relative z-10"
							/>
						{/if}
					</div>
					<div class="relative z-20 font-bold underline">{formatSignerFullName(signer2)}</div>
				</div>

				<!-- Kolom 3 (Opsional): Mengetahui -->
				{#if content.signatureColumns === 3}
					<div class="relative">
						<div class="relative z-20 min-h-[1.5em]">{content.signer3Label || 'Mengetahui,'}</div>
						<div class="h-20 relative flex items-center justify-center">
							{#if content.showSignatureImages && signer3?.signatureFileId}
								<img
									src="/api/files/{signer3.signatureFileId}"
									alt="TTD 3"
									class="max-h-16 object-contain relative z-10"
								/>
							{/if}
						</div>
						<div class="relative z-20 font-bold underline">{formatSignerFullName(signer3)}</div>
					</div>
				{/if}
			</div>
		</div>

		<!-- CATATAN -->
		{#if content.showCatatan && content.catatanText?.trim()}
			<div class="mt-8 text-[10pt]">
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
			<div class="{content.showCatatan && content.catatanText?.trim() ? 'mt-4' : 'mt-8'} text-[10pt]">
				<div class="font-bold underline">Tembusan:</div>
				<ol class="list-decimal ml-5 mt-1">
					{#each content.tembusanList.filter((t) => t.trim()) as item}
						<li>{item}</li>
					{/each}
				</ol>
			</div>
		{/if}
	</div>
</div>
