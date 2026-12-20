<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { ChevronDown } from '@lucide/svelte';
	import LetterPreview, {
		type OrgInfo,
		type OutgoingContent,
		type SignerInfo
	} from './LetterPreview.svelte';
	import ScaledPaperWrapper from './ScaledPaperWrapper.svelte';
	import { formatDualDate, todayIsoJakarta } from '#lib/utils/date.js';

	interface LetterTypeOption {
		id: number;
		code: string;
		name: string;
		defaultPaperSize: string;
	}

	interface SectionOption {
		id: number;
		code: string;
		name: string;
	}

	let {
		org,
		letterTypes,
		sections,
		signers,
		initialData,
		errorMsg = '',
		successMsg = '',
		isEdit = false,
		letterStatus = 'draft',
		verificationUrl = '',
		onDirtyChange
	}: {
		org: OrgInfo | null;
		letterTypes: LetterTypeOption[];
		sections: SectionOption[];
		signers: SignerInfo[];
		initialData?: {
			id?: number;
			letterTypeId?: number;
			sectionId?: number;
			dateMasehi?: string;
			hijriOffset?: number;
			subject?: string;
			attachment?: string;
			paperSize?: 'A4' | 'F4';
			letterNumber?: string;
			isManualNumber?: boolean;
			tags?: string;
			content?: Partial<OutgoingContent>;
		};
		errorMsg?: string;
		successMsg?: string;
		isEdit?: boolean;
		letterStatus?: string;
		verificationUrl?: string;
		onDirtyChange?: (dirty: boolean) => void;
	} = $props();

	const defaultContent: OutgoingContent = {
		recipientName: initialData?.content?.recipientName ?? '',
		recipientPlace: initialData?.content?.recipientPlace ?? 'Tempat',
		openingGreeting:
			initialData?.content?.openingGreeting ?? "Assalamu'alaikum Warahmatullahi Wabarakatuh",
		openingParagraph:
			initialData?.content?.openingParagraph ??
			'Dengan hormat, semoga Bapak/Ibu senantiasa dalam keadaan sehat wal afiat serta mendapat lindungan Allah SWT dalam menjalankan aktivitas sehari-hari.',
		bodyParagraphs:
			initialData?.content?.bodyParagraphs && initialData.content.bodyParagraphs.length > 0
				? initialData.content.bodyParagraphs
				: [''],
		closingParagraph:
			initialData?.content?.closingParagraph ??
			'Demikian surat ini kami sampaikan. Atas perhatian dan kerja samanya kami ucapkan terima kasih.',
		closingGreeting:
			initialData?.content?.closingGreeting ?? "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
		useFirstLineIndent: initialData?.content?.useFirstLineIndent ?? false,
		hasEventDetails: initialData?.content?.hasEventDetails ?? false,
		eventDate: initialData?.content?.eventDate ?? '',
		eventTime: initialData?.content?.eventTime ?? '',
		eventLocation: initialData?.content?.eventLocation ?? '',
		eventName: initialData?.content?.eventName ?? '',
		signatureColumns: initialData?.content?.signatureColumns ?? 2,
		signer1Id: initialData?.content?.signer1Id ?? (signers[0]?.id ?? null),
		signer2Id: initialData?.content?.signer2Id ?? (signers[1]?.id ?? null),
		signer3Id: initialData?.content?.signer3Id ?? null,
		signer3Label: initialData?.content?.signer3Label ?? 'Mengetahui,',
		showSignatureImages: initialData?.content?.showSignatureImages ?? true,
		sig1Transform: initialData?.content?.sig1Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 },
		sig2Transform: initialData?.content?.sig2Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 },
		sig3Transform: initialData?.content?.sig3Transform ?? { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 },
		showStamp: initialData?.content?.showStamp ?? false,
		stampOffsetX: initialData?.content?.stampOffsetX ?? -18,
		stampOffsetY: initialData?.content?.stampOffsetY ?? 0,
		stampScale: initialData?.content?.stampScale ?? 1,
		stampRotate: initialData?.content?.stampRotate ?? 0,
		showCatatan: initialData?.content?.showCatatan ?? false,
		catatanText: initialData?.content?.catatanText ?? '',
		showTembusan: initialData?.content?.showTembusan ?? false,
		tembusanList:
			initialData?.content?.tembusanList && initialData.content.tembusanList.length > 0
				? initialData.content.tembusanList
				: [''],
		showQrCode: initialData?.content?.showQrCode ?? true
	};

	let letterTypeId = $state(initialData?.letterTypeId ?? letterTypes[0]?.id ?? 0);
	let sectionId = $state(initialData?.sectionId ?? sections[0]?.id ?? 0);
	let dateMasehi = $state(initialData?.dateMasehi ?? todayIsoJakarta());
	let hijriOffset = $state(initialData?.hijriOffset ?? 0);
	let subject = $state(initialData?.subject ?? '');
	let attachment = $state(initialData?.attachment ?? '-');
	let paperSize = $state<'A4' | 'F4'>(initialData?.paperSize ?? 'A4');
	let isManualNumber = $state(initialData?.isManualNumber ?? false);
	let manualLetterNumber = $state(initialData?.letterNumber ?? '');
	let tags = $state(initialData?.tags ?? '');
	let content = $state<OutgoingContent>(defaultContent);

	let previewNumber = $state(initialData?.letterNumber ?? '');
	let bodyText = $state(defaultContent.bodyParagraphs.join('\n\n'));
	let tembusanText = $state(defaultContent.tembusanList.join('\n'));
	let openingTextarea: HTMLTextAreaElement | undefined = $state();
	let bodyTextarea: HTMLTextAreaElement | undefined = $state();
	let catatanTextarea: HTMLTextAreaElement | undefined = $state();

	function wrapSelection(
		el: HTMLTextAreaElement | undefined,
		current: string,
		marker: '**' | '*',
		apply: (next: string) => void
	) {
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		const selected = current.slice(start, end) || 'teks';
		apply(current.slice(0, start) + marker + selected + marker + current.slice(end));
	}

	$effect(() => {
		content.bodyParagraphs = bodyText.split(/\n{2,}/).map((p) => p.trim());
	});

	$effect(() => {
		content.tembusanList = tembusanText.split('\n').map((t) => t.trim());
	});

	async function refreshPreviewNumber() {
		if (isManualNumber || (isEdit && initialData?.letterNumber)) return;
		if (!dateMasehi || !sectionId || !letterTypeId) return;
		try {
			const res = await fetch(
				`/api/letters/preview-number?date=${encodeURIComponent(dateMasehi)}&sectionId=${sectionId}&letterTypeId=${letterTypeId}`
			);
			if (res.ok) {
				const json = await res.json();
				previewNumber = json.formattedNumber || '';
			}
		} catch {
			// abaikan
		}
	}

	$effect(() => {
		// Trigger pratinjau setiap kali tanggal, bagian, atau jenis berubah
		void dateMasehi;
		void sectionId;
		void letterTypeId;
		void isManualNumber;
		refreshPreviewNumber();
	});

	function onLetterTypeChange(newId: number) {
		letterTypeId = newId;
		const found = letterTypes.find((t) => t.id === newId);
		if (found && (found.defaultPaperSize === 'A4' || found.defaultPaperSize === 'F4')) {
			paperSize = found.defaultPaperSize;
		}
	}

	const displayedNumber = $derived(
		isManualNumber ? manualLetterNumber : initialData?.letterNumber || previewNumber
	);
	const dualDate = $derived(formatDualDate(dateMasehi, hijriOffset));
	const isCancelled = $derived(letterStatus === 'cancelled');

	let openSections = $state({ s1: true, s2: false, s3: false });
	let isSubmitting = $state(false);

	const currentSnapshot = $derived(
		JSON.stringify({
			letterTypeId,
			sectionId,
			dateMasehi,
			hijriOffset,
			subject,
			attachment,
			paperSize,
			isManualNumber,
			manualLetterNumber,
			tags,
			content
		})
	);
	let savedSnapshot = $state('');

	$effect(() => {
		if (!savedSnapshot) {
			savedSnapshot = currentSnapshot;
		}
	});

	const hasUnsavedChanges = $derived(Boolean(savedSnapshot) && currentSnapshot !== savedSnapshot && !isSubmitting);

	$effect(() => {
		onDirtyChange?.(hasUnsavedChanges);
	});

	$effect(() => {
		if (!hasUnsavedChanges) return;
		const handler = (e: BeforeUnloadEvent) => {
			e.preventDefault();
		};
		window.addEventListener('beforeunload', handler);
		return () => window.removeEventListener('beforeunload', handler);
	});

	beforeNavigate(({ cancel }) => {
		if (hasUnsavedChanges && !confirm('Ada perubahan surat yang belum disimpan. Yakin ingin meninggalkan halaman ini?')) {
			cancel();
		}
	});

	function ensureRequiredSectionsOpen() {
		if (!subject.trim() || !dateMasehi || (isManualNumber && !manualLetterNumber.trim())) {
			openSections.s1 = true;
		}
		if (!content.recipientName.trim()) {
			openSections.s2 = true;
		}
	}
</script>

{#if errorMsg}
	<div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>
{/if}
{#if successMsg}
	<div class="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{successMsg}</div>
{/if}

<div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
	<!-- FORM EDITOR (Kiri) -->
	<form
		method="POST"
		action={isEdit ? '?/update' : '?/create'}
		use:enhance={() => {
			isSubmitting = true;
			const snapshotAtSubmit = currentSnapshot;
			return async ({ result, update }) => {
				try {
					await update();
					if (result.type === 'success' || result.type === 'redirect') {
						savedSnapshot = snapshotAtSubmit;
					}
				} finally {
					isSubmitting = false;
				}
			};
		}}
		class="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3"
	>
		<input type="hidden" name="contentJson" value={JSON.stringify(content)} />

		<!-- Bagian 1: Identitas & Penomoran -->
		<div class="rounded-lg border border-slate-200 overflow-hidden">
			<button
				type="button"
				onclick={() => (openSections.s1 = !openSections.s1)}
				aria-expanded={openSections.s1}
				class="w-full flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100/80 text-left cursor-pointer transition"
			>
				<span class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
					1. Identitas &amp; Penomoran
				</span>
				<ChevronDown class="w-4 h-4 text-slate-500 shrink-0 transition-transform {openSections.s1 ? 'rotate-180' : ''}" />
			</button>
			<div class="p-4 space-y-3 border-t border-slate-100 {openSections.s1 ? '' : 'hidden'}">

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="letterTypeId" class="block text-xs font-medium text-slate-700 mb-1">Jenis Surat</label>
					<select
						id="letterTypeId"
						name="letterTypeId"
						value={letterTypeId}
						onchange={(e) => onLetterTypeChange(Number(e.currentTarget.value))}
						disabled={isCancelled}
						class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
					>
						{#each letterTypes as lt}
							<option value={lt.id}>{lt.code} - {lt.name}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="sectionId" class="block text-xs font-medium text-slate-700 mb-1">Kode Bagian</label>
					<select
						id="sectionId"
						name="sectionId"
						bind:value={sectionId}
						disabled={isCancelled}
						class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
					>
						{#each sections as sec}
							<option value={sec.id}>{sec.code} - {sec.name}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="dateMasehi" class="block text-xs font-medium text-slate-700 mb-1">Tanggal Surat</label>
					<input id="dateMasehi" name="dateMasehi" type="date" bind:value={dateMasehi} required class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" />
				</div>
				<div>
					<label for="hijriOffset" class="block text-xs font-medium text-slate-700 mb-1">Koreksi Hijriyah</label>
					<select id="hijriOffset" name="hijriOffset" bind:value={hijriOffset} class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white">
						<option value={-1}>-1 Hari</option>
						<option value={0}>0 Hari</option>
						<option value={1}>+1 Hari</option>
					</select>
				</div>
			</div>
			<p class="text-xs text-slate-500">Tanggal Ganda: <strong class="text-slate-700">{dualDate.combined}</strong></p>

			<div class="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-xs font-medium text-slate-700">Pratinjau Nomor Surat:</span>
					<div class="flex flex-wrap items-center gap-3">
						<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 font-medium cursor-pointer">
							<input
								type="checkbox"
								checked={isManualNumber && manualLetterNumber.trim().toUpperCase() === 'ISTIMEWA'}
								onchange={(e) => {
									if (e.currentTarget.checked) {
										isManualNumber = true;
										manualLetterNumber = 'ISTIMEWA';
									} else {
										isManualNumber = false;
										manualLetterNumber = '';
									}
								}}
							/>
							Nomor Istimewa
						</label>
						<label class="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
							<input type="checkbox" name="isManualNumber" bind:checked={isManualNumber} />
							Pakai nomor tertentu
						</label>
					</div>
				</div>
				{#if isManualNumber}
					<input
						name="manualLetterNumber"
						type="text"
						bind:value={manualLetterNumber}
						placeholder="Contoh: 12/IKPM-Jambi/B-f/IV/2025"
						class="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white font-mono"
					/>
				{:else}
					<div class="font-mono text-sm font-semibold text-blue-900">{displayedNumber || '-'}</div>
				{/if}
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="paperSize" class="block text-xs font-medium text-slate-700 mb-1">Ukuran Kertas</label>
					<select id="paperSize" name="paperSize" bind:value={paperSize} class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white">
						<option value="A4">A4 (Surat Umum)</option>
						<option value="F4">F4 (SK/Berita Acara)</option>
					</select>
				</div>
				<div>
					<label for="attachment" class="block text-xs font-medium text-slate-700 mb-1">Lampiran</label>
					<input id="attachment" name="attachment" type="text" bind:value={attachment} class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" />
				</div>
			</div>

			<div>
				<label for="subject" class="block text-xs font-medium text-slate-700 mb-1">
					Perihal/Hal <span class="font-normal text-slate-500">(gunakan &lt;br&gt; untuk baris baru)</span>
				</label>
				<input id="subject" name="subject" type="text" bind:value={subject} required placeholder="Contoh: Permohonan Peminjaman Tempat" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			</div>
		</div>

		<!-- Bagian 2: Tujuan & Isi Surat -->
		<div class="rounded-lg border border-slate-200 overflow-hidden">
			<button
				type="button"
				onclick={() => (openSections.s2 = !openSections.s2)}
				aria-expanded={openSections.s2}
				class="w-full flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100/80 text-left cursor-pointer transition"
			>
				<span class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
					2. Tujuan &amp; Isi Surat
				</span>
				<ChevronDown class="w-4 h-4 text-slate-500 shrink-0 transition-transform {openSections.s2 ? 'rotate-180' : ''}" />
			</button>
			<div class="p-4 space-y-3 border-t border-slate-100 {openSections.s2 ? '' : 'hidden'}">

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="recipientName" class="block text-xs font-medium text-slate-700 mb-1">
						Kepada Yth. <span class="font-normal text-slate-500">(bisa pakai &lt;br&gt;)</span>
					</label>
					<input id="recipientName" type="text" bind:value={content.recipientName} required placeholder="Nama/Jabatan Tujuan" class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" />
				</div>
				<div>
					<label for="recipientPlace" class="block text-xs font-medium text-slate-700 mb-1">di (Tempat)</label>
					<input id="recipientPlace" type="text" bind:value={content.recipientPlace} placeholder="Tempat/Kota" class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" />
				</div>
			</div>

			<div>
				<label for="openingGreeting" class="block text-xs font-medium text-slate-700 mb-1">Salam Pembuka (Italic)</label>
				<input id="openingGreeting" type="text" bind:value={content.openingGreeting} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm italic" />
			</div>

			<div>
				<div class="flex items-center justify-between gap-2 mb-1">
					<label for="openingParagraph" class="text-xs font-medium text-slate-700">Paragraf Pembuka</label>
					<div class="flex items-center gap-1.5">
						<button
							type="button"
							onclick={() => wrapSelection(openingTextarea, content.openingParagraph, '**', (v) => (content.openingParagraph = v))}
							title="Tebalkan teks terpilih (**teks**)"
							class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							B
						</button>
						<button
							type="button"
							onclick={() => wrapSelection(openingTextarea, content.openingParagraph, '*', (v) => (content.openingParagraph = v))}
							title="Miringkan teks terpilih (*teks*)"
							class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs italic font-serif text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							I
						</button>
					</div>
				</div>
				<textarea id="openingParagraph" bind:this={openingTextarea} rows="2" bind:value={content.openingParagraph} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
			</div>

			<div>
				<div class="flex flex-wrap items-center justify-between gap-2 mb-1">
					<label for="bodyText" class="text-xs font-medium text-slate-700">Isi Pokok (pisahkan paragraf dengan baris kosong)</label>
					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => wrapSelection(bodyTextarea, bodyText, '**', (v) => (bodyText = v))}
							title="Tebalkan teks terpilih (**teks**)"
							class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							B
						</button>
						<button
							type="button"
							onclick={() => wrapSelection(bodyTextarea, bodyText, '*', (v) => (bodyText = v))}
							title="Miringkan teks terpilih (*teks*)"
							class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs italic font-serif text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							I
						</button>
						<label class="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer ml-1">
							<input type="checkbox" bind:checked={content.useFirstLineIndent} />
							Indent baris pertama
						</label>
					</div>
				</div>
				<textarea id="bodyText" bind:this={bodyTextarea} rows="5" bind:value={bodyText} placeholder="Tulis isi pokok surat... Gunakan **tebal** atau *miring*." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
			</div>

			<!-- Detail Acara -->
			<div class="p-3 rounded-lg border border-slate-200 space-y-2">
				<label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
					<input type="checkbox" bind:checked={content.hasEventDetails} />
					Sertakan Blok Detail Acara (Undangan/Kegiatan)
				</label>
				{#if content.hasEventDetails}
					<div class="grid grid-cols-2 gap-2 pt-2">
						<div>
							<label for="eventDate" class="block text-[11px] text-slate-600 mb-0.5">Tanggal Acara</label>
							<input id="eventDate" type="date" bind:value={content.eventDate} class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
						</div>
						<div>
							<label for="eventTime" class="block text-[11px] text-slate-600 mb-0.5">Waktu</label>
							<input id="eventTime" type="text" bind:value={content.eventTime} placeholder="09.00 WIB - Selesai" class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
						</div>
						<div class="col-span-2">
							<label for="eventLocation" class="block text-[11px] text-slate-600 mb-0.5">Tempat</label>
							<input id="eventLocation" type="text" bind:value={content.eventLocation} placeholder="Aula Sekretariat" class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
						</div>
						<div class="col-span-2">
							<label for="eventName" class="block text-[11px] text-slate-600 mb-0.5">Nama Acara</label>
							<input id="eventName" type="text" bind:value={content.eventName} placeholder="Rapat Pengurus Cabang" class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
						</div>
					</div>
				{/if}
			</div>

			<div>
				<label for="closingParagraph" class="block text-xs font-medium text-slate-700 mb-1">Paragraf Penutup</label>
				<textarea id="closingParagraph" rows="2" bind:value={content.closingParagraph} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
			</div>

			<div>
				<label for="closingGreeting" class="block text-xs font-medium text-slate-700 mb-1">Salam Penutup (Italic)</label>
				<input id="closingGreeting" type="text" bind:value={content.closingGreeting} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm italic" />
			</div>
			</div>
		</div>

		<!-- Bagian 3: Pengesahan, Stempel & Tembusan -->
		<div class="rounded-lg border border-slate-200 overflow-hidden">
			<button
				type="button"
				onclick={() => (openSections.s3 = !openSections.s3)}
				aria-expanded={openSections.s3}
				class="w-full flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 hover:bg-slate-100/80 text-left cursor-pointer transition"
			>
				<span class="text-sm font-semibold text-slate-900 uppercase tracking-wide">
					3. Pengesahan, Stempel &amp; Tembusan
				</span>
				<ChevronDown class="w-4 h-4 text-slate-500 shrink-0 transition-transform {openSections.s3 ? 'rotate-180' : ''}" />
			</button>
			<div class="p-4 space-y-3 border-t border-slate-100 {openSections.s3 ? '' : 'hidden'}">

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="sigCols" class="block text-xs font-medium text-slate-700 mb-1">Kolom Pengesahan</label>
					<select id="sigCols" bind:value={content.signatureColumns} class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white">
						<option value={2}>2 Kolom (Ketua & Sekretaris)</option>
						<option value={3}>3 Kolom (+ Mengetahui)</option>
					</select>
				</div>
				<div>
					<label for="tags" class="block text-xs font-medium text-slate-700 mb-1">Tag Arsip (opsional)</label>
					<input id="tags" name="tags" type="text" bind:value={tags} placeholder="rapat, undangan" class="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm" />
				</div>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="signer1" class="block text-xs font-medium text-slate-700 mb-1">Penandatangan 1</label>
					<select id="signer1" bind:value={content.signer1Id} class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
						<option value={null}>-- Pilih --</option>
						{#each signers as s}
							<option value={s.id}>{s.name} ({s.positionLabel})</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="signer2" class="block text-xs font-medium text-slate-700 mb-1">Penandatangan 2</label>
					<select id="signer2" bind:value={content.signer2Id} class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
						<option value={null}>-- Pilih --</option>
						{#each signers as s}
							<option value={s.id}>{s.name} ({s.positionLabel})</option>
						{/each}
					</select>
				</div>
			</div>

			{#if content.signatureColumns === 3}
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="signer3Label" class="block text-xs font-medium text-slate-700 mb-1">Label Kolom 3</label>
						<input id="signer3Label" type="text" bind:value={content.signer3Label} class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
					</div>
					<div>
						<label for="signer3" class="block text-xs font-medium text-slate-700 mb-1">Penandatangan 3</label>
						<select id="signer3" bind:value={content.signer3Id} class="w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white">
							<option value={null}>-- Pilih --</option>
							{#each signers as s}
								<option value={s.id}>{s.name} ({s.positionLabel})</option>
							{/each}
						</select>
					</div>
				</div>
			{/if}

			<div class="p-3 rounded-lg border border-slate-200 space-y-3">
				<div class="flex flex-wrap gap-4">
					<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
						<input type="checkbox" bind:checked={content.showSignatureImages} />
						Tempel Scan TTD
					</label>
					<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
						<input type="checkbox" bind:checked={content.showStamp} />
						Pasang Stempel
					</label>
				</div>

				{#if content.showSignatureImages}
					{@const sigSlots = [
						{ label: 'TTD 1', t: (content.sig1Transform ??= { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }) },
						{ label: 'TTD 2', t: (content.sig2Transform ??= { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }) },
						...(content.signatureColumns === 3
							? [{ label: 'TTD 3', t: (content.sig3Transform ??= { offsetX: 0, offsetY: 0, scale: 1, rotate: 0 }) }]
							: [])
					]}
					<div class="space-y-2 pt-2 border-t border-slate-100">
						{#each sigSlots as slot}
							<div class="space-y-1">
								<div class="text-[11px] font-semibold text-slate-700">Atur {slot.label}</div>
								<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
									<div>
										<span class="block text-[10px] text-slate-500">Geser X ({slot.t.offsetX}px)</span>
										<input type="range" min="-80" max="80" bind:value={slot.t.offsetX} class="w-full" />
									</div>
									<div>
										<span class="block text-[10px] text-slate-500">Geser Y ({slot.t.offsetY}px)</span>
										<input type="range" min="-50" max="50" bind:value={slot.t.offsetY} class="w-full" />
									</div>
									<div>
										<span class="block text-[10px] text-slate-500">Ukuran ({Math.round(slot.t.scale * 100)}%)</span>
										<input type="range" min="0.5" max="2" step="0.05" bind:value={slot.t.scale} class="w-full" />
									</div>
									<div>
										<span class="block text-[10px] text-slate-500">Putar ({slot.t.rotate}°)</span>
										<input type="range" min="-180" max="180" step="1" bind:value={slot.t.rotate} class="w-full" />
									</div>
								</div>
							</div>
						{/each}
					</div>
				{/if}

				{#if content.showStamp}
					<div class="pt-2 border-t border-slate-100 space-y-1">
						<div class="text-[11px] font-semibold text-slate-700">Atur Stempel</div>
						<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
							<div>
								<label for="stX" class="block text-[10px] text-slate-500">Geser X ({content.stampOffsetX}px)</label>
								<input id="stX" type="range" min="-80" max="150" bind:value={content.stampOffsetX} class="w-full" />
							</div>
							<div>
								<label for="stY" class="block text-[10px] text-slate-500">Geser Y ({content.stampOffsetY}px)</label>
								<input id="stY" type="range" min="-60" max="60" bind:value={content.stampOffsetY} class="w-full" />
							</div>
							<div>
								<label for="stScale" class="block text-[10px] text-slate-500">Ukuran ({Math.round(content.stampScale * 100)}%)</label>
								<input id="stScale" type="range" min="0.6" max="2" step="0.05" bind:value={content.stampScale} class="w-full" />
							</div>
							<div>
								<label for="stRot" class="block text-[10px] text-slate-500">Putar ({content.stampRotate ?? 0}°)</label>
								<input id="stRot" type="range" min="-180" max="180" step="1" bind:value={content.stampRotate} class="w-full" />
							</div>
						</div>
					</div>
				{/if}
			</div>

			<div class="space-y-2">
				<div class="flex items-center justify-between gap-2">
					<label class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
						<input type="checkbox" bind:checked={content.showCatatan} />
						Tampilkan Catatan
					</label>
					{#if content.showCatatan}
						<div class="flex items-center gap-1.5">
							<button
								type="button"
								onclick={() => wrapSelection(catatanTextarea, content.catatanText ?? '', '**', (v) => (content.catatanText = v))}
								title="Tebalkan teks terpilih (**teks**)"
								class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
							>
								B
							</button>
							<button
								type="button"
								onclick={() => wrapSelection(catatanTextarea, content.catatanText ?? '', '*', (v) => (content.catatanText = v))}
								title="Miringkan teks terpilih (*teks*)"
								class="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs italic font-serif text-slate-700 hover:bg-slate-100 cursor-pointer"
							>
								I
							</button>
						</div>
					{/if}
				</div>
				{#if content.showCatatan}
					<textarea bind:this={catatanTextarea} rows="2" bind:value={content.catatanText} placeholder="Tulis catatan di sini... Gunakan **tebal** atau *miring*." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"></textarea>
				{/if}
			</div>

			<div class="space-y-2">
				<label class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
					<input type="checkbox" bind:checked={content.showTembusan} />
					Tampilkan Tembusan
				</label>
				{#if content.showTembusan}
					<textarea rows="2" bind:value={tembusanText} placeholder="Satu baris per tembusan" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"></textarea>
				{/if}
			</div>

			<div>
				<label class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
					<input type="checkbox" bind:checked={content.showQrCode} />
					Tampilkan QR Code Verifikasi Keaslian (Kanan Bawah)
				</label>
			</div>
			</div>
		</div>

		{#if !isCancelled}
			<div class="pt-3 border-t border-slate-200 space-y-2">
				{#if hasUnsavedChanges}
					<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-800">
						Ada perubahan yang belum disimpan.
					</div>
				{/if}
				<div class="flex flex-wrap gap-2">
					<button
						type="submit"
						name="intent"
						value="draft"
						onclick={ensureRequiredSectionsOpen}
						class="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
					>
						Simpan Draf
					</button>
					<button
						type="submit"
						name="intent"
						value="final"
						onclick={ensureRequiredSectionsOpen}
						class="flex-1 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer"
					>
						Simpan Final & Terbitkan Nomor
					</button>
				</div>
			</div>
		{/if}
	</form>

	<!-- LIVE PREVIEW KERTAS (Kanan) -->
	<div class="xl:col-span-7 sticky top-4">
		<div class="mb-2 flex items-center justify-between">
			<span class="text-xs font-medium text-slate-600">Pratinjau Kertas ({paperSize})</span>
			<span class="text-xs text-slate-500">Margin: Atas 10mm, Bawah 20mm, Kiri 25mm, Kanan 20mm</span>
		</div>
		<ScaledPaperWrapper {paperSize}>
			<LetterPreview
				{org}
				{signers}
				letterNumber={displayedNumber}
				{dateMasehi}
				{hijriOffset}
				{attachment}
				{subject}
				{paperSize}
				{verificationUrl}
				{content}
			/>
		</ScaledPaperWrapper>
	</div>
</div>
