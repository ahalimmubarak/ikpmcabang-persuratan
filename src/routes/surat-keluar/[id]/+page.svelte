<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { toJpeg } from 'html-to-image';
	import OutgoingLetterEditor from '#lib/components/OutgoingLetterEditor.svelte';
	import LetterPreview, { type OutgoingContent } from '#lib/components/LetterPreview.svelte';
	import ScaledPaperWrapper from '#lib/components/ScaledPaperWrapper.svelte';
	import type { ActionData, PageData } from './$types.js';
	import { ArrowLeft, FileText, Image, Ban, Pencil, Eye } from '@lucide/svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let exportingJpg = $state(false);
	let uploadingScan = $state(false);
	let hasUnsavedChanges = $state(false);
	const isPreviewOnly = $derived(page.url.searchParams.get('mode') === 'preview');

	function confirmExportIfDirty(e: MouseEvent) {
		if (
			hasUnsavedChanges &&
			!confirm('Ada perubahan yang belum disimpan. Ekspor PDF/Word menggunakan data terakhir yang tersimpan di server. Lanjutkan?')
		) {
			e.preventDefault();
		}
	}
	const previewContent = $derived<OutgoingContent>({
		recipientName: '',
		recipientPlace: 'Tempat',
		openingGreeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
		openingParagraph: '',
		bodyParagraphs: [''],
		closingParagraph: '',
		closingGreeting: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
		useFirstLineIndent: false,
		hasEventDetails: false,
		eventDate: '',
		eventTime: '',
		eventLocation: '',
		eventName: '',
		signatureColumns: 2,
		signer1Id: null,
		signer2Id: null,
		signer3Id: null,
		signer3Label: 'Mengetahui,',
		showSignatureImages: true,
		showStamp: true,
		stampOffsetX: -18,
		stampOffsetY: 0,
		stampScale: 1,
		stampRotate: 0,
		showCatatan: false,
		catatanText: '',
		showTembusan: false,
		tembusanList: [],
		showQrCode: true,
		...((data.letter.contentJson as Partial<OutgoingContent>) ?? {})
	});

	async function exportAsJpg() {
		const el = document.getElementById('letter-paper-preview');
		if (!el) return;
		exportingJpg = true;
		try {
			const dataUrl = await toJpeg(el, {
				quality: 0.95,
				pixelRatio: 2,
				backgroundColor: '#ffffff'
			});
			const link = document.createElement('a');
			const safeName = (data.letter.letterNumber || `surat-${data.letter.id}`).replace(
				/[^a-zA-Z0-9_-]/g,
				'_'
			);
			link.download = `${safeName}.jpg`;
			link.href = dataUrl;
			link.click();
		} catch (err) {
			alert(`Gagal mengekspor JPG: ${err instanceof Error ? err.message : 'Error'}`);
		} finally {
			exportingJpg = false;
		}
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<a href="/surat-keluar" class="inline-flex items-center gap-1.5 text-xs text-blue-900 hover:underline">
				<ArrowLeft class="w-3.5 h-3.5" />
				<span>Kembali ke Daftar Surat Keluar</span>
			</a>
			<div class="flex items-center gap-3 mt-1">
				<h1 class="text-2xl font-semibold text-slate-900">Detail Surat Keluar</h1>
				<span class="rounded-full px-2.5 py-0.5 text-xs font-medium border {data.letter.status === 'final' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : data.letter.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}">
					{data.letter.status === 'final' ? 'Final' : data.letter.status === 'cancelled' ? 'Dibatalkan' : 'Draf'}
				</span>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if isPreviewOnly}
				<a
					href="/surat-keluar/{data.letter.id}"
					class="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800"
				>
					<Pencil class="w-3.5 h-3.5" />
					<span>Edit Surat</span>
				</a>
			{:else if data.letter.status === 'final' || data.letter.status === 'cancelled'}
				<a
					href="/surat-keluar/{data.letter.id}?mode=preview"
					class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
				>
					<Eye class="w-3.5 h-3.5" />
					<span>Mode Preview</span>
				</a>
			{/if}
			<a
				href="/api/letters/{data.letter.id}/export-pdf"
				target="_blank"
				onclick={confirmExportIfDirty}
				class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
			>
				<FileText class="w-3.5 h-3.5" />
				<span>Ekspor PDF</span>
			</a>
			<a
				href="/api/letters/{data.letter.id}/export-docx"
				onclick={confirmExportIfDirty}
				class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
			>
				<FileText class="w-3.5 h-3.5" />
				<span>Ekspor Word (.docx)</span>
			</a>
			<button
				type="button"
				onclick={exportAsJpg}
				disabled={exportingJpg}
				class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
			>
				<Image class="w-3.5 h-3.5" />
				<span>{exportingJpg ? 'Memproses JPG...' : 'Ekspor JPG (.jpg)'}</span>
			</button>
			{#if data.letter.status !== 'cancelled'}
				<form
					method="POST"
					action="?/cancelNumber"
					use:enhance={({ cancel }) => {
						if (!confirm('Batalkan surat ini? Nomor surat akan tetap tercatat sebagai Dibatalkan dan tidak dapat dipakai ulang.')) {
							cancel();
						}
					}}
				>
					<button type="submit" class="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer">
						<Ban class="w-3.5 h-3.5" />
						<span>Batalkan Nomor</span>
					</button>
				</form>
			{/if}
		</div>
	</div>

	{#if isPreviewOnly}
		<div class="bg-slate-200/70 rounded-xl border border-slate-300 p-3 sm:p-4">
			<ScaledPaperWrapper paperSize={data.letter.paperSize === 'F4' ? 'F4' : 'A4'}>
				<div class="shadow-md">
					<LetterPreview
						org={data.org}
						signers={data.signers}
						letterNumber={data.letter.letterNumber ?? ''}
						dateMasehi={data.letter.dateMasehi}
						hijriOffset={data.letter.hijriOffset}
						attachment={data.letter.attachment}
						subject={data.letter.subject}
						paperSize={data.letter.paperSize === 'F4' ? 'F4' : 'A4'}
						verificationUrl={data.verificationUrl}
						content={previewContent}
					/>
				</div>
			</ScaledPaperWrapper>
		</div>
	{:else}
		<!-- Checklist QA Otomatis sebelum Ekspor PDF -->
		{#if data.qaWarnings.length > 0}
			<div class="rounded-xl border border-amber-300 bg-amber-50 p-4">
				<h2 class="text-sm font-semibold text-amber-900">Checklist QA Sebelum Ekspor PDF ({data.qaWarnings.length} catatan)</h2>
				<ul class="mt-2 list-disc ml-5 space-y-1 text-xs text-amber-800">
					{#each data.qaWarnings as w}
						<li>{w.message}</li>
					{/each}
				</ul>
			</div>
		{:else}
			<div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
				Checklist QA: Semua pemeriksaan (nomor tanpa spasi, sinkronisasi Hijriyah, penandatangan, margin) lolos dan siap cetak.
			</div>
		{/if}

		<OutgoingLetterEditor
			org={data.org}
			letterTypes={data.letterTypes}
			sections={data.sections}
			signers={data.signers}
			isEdit={true}
			letterStatus={data.letter.status}
			verificationUrl={data.verificationUrl}
			onDirtyChange={(dirty) => (hasUnsavedChanges = dirty)}
			initialData={{
				id: data.letter.id,
				letterTypeId: data.letter.letterTypeId ?? undefined,
				sectionId: data.letter.sectionId ?? undefined,
				dateMasehi: data.letter.dateMasehi,
				hijriOffset: data.letter.hijriOffset,
				subject: data.letter.subject,
				attachment: data.letter.attachment,
				paperSize: data.letter.paperSize === 'F4' ? 'F4' : 'A4',
				letterNumber: data.letter.letterNumber ?? '',
				isManualNumber: data.letter.isManualNumber,
				tags: data.letter.tags,
				content: (data.letter.contentJson as Partial<OutgoingContent>) ?? {}
			}}
			errorMsg={form?.error ?? ''}
			successMsg={form?.success ?? ''}
		/>
	{/if}

	<!-- Upload Scan Versi Final Bertanda Tangan -->
	<section class="bg-white rounded-xl border border-slate-200 p-5">
		<h2 class="text-base font-semibold text-slate-900">Arsip Scan Versi Final Bertanda Tangan</h2>
		{#if form?.scanError}
			<div class="mt-3 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
				{form.scanError}
			</div>
		{/if}
		{#if form?.scanSuccess}
			<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700">
				{form.scanSuccess}
			</div>
		{/if}
		<form
			method="POST"
			action="?/uploadScan"
			enctype="multipart/form-data"
			use:enhance={() => {
				uploadingScan = true;
				return async ({ update }) => {
					try {
						await update();
					} finally {
						uploadingScan = false;
					}
				};
			}}
			class="mt-3 flex flex-wrap items-center gap-3"
		>
			<input name="scanFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" required class="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 py-2 file:text-xs file:font-medium" />
			<select
				name="qrMode"
				aria-label="Penempatan QR verifikasi untuk PDF"
				class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-900 focus:outline-none"
			>
				<option value="all" selected>Tempel QR di setiap halaman (PDF)</option>
				<option value="last">Tempel QR di halaman terakhir saja (PDF)</option>
				<option value="none">Tanpa QR (simpan file asli)</option>
			</select>
			<button
				type="submit"
				disabled={uploadingScan}
				class="rounded-lg bg-blue-900 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
			>
				{uploadingScan ? 'Mengunggah & memproses...' : 'Unggah Scan Final'}
			</button>
		</form>
		<p class="mt-2 text-[11px] text-slate-500">
			Penempelan QR verifikasi hanya diproses untuk berkas PDF. Berkas gambar (PNG/JPG/WEBP) disimpan sesuai file asli.
		</p>

		{#if data.files.length > 0}
			<ul class="mt-4 divide-y divide-slate-100 text-sm">
				{#each data.files as f}
					<li class="py-2 flex items-center justify-between gap-3">
						<span class="text-slate-700 truncate">{f.originalName} ({Math.round(f.sizeBytes / 1024)} KB)</span>
						<div class="flex items-center gap-3 shrink-0">
							<a href="/api/files/{f.id}" target="_blank" class="text-xs text-blue-900 hover:underline">Lihat</a>
							<a href="/api/files/{f.id}?download=1" class="text-xs text-slate-600 hover:underline">Unduh</a>
							<form
								method="POST"
								action="?/deleteScan"
								use:enhance
								onsubmit={(e) => {
									if (!confirm(`Hapus berkas "${f.originalName}"?`)) e.preventDefault();
								}}
								class="inline"
							>
								<input type="hidden" name="fileId" value={f.id} />
								<button type="submit" class="text-xs text-red-700 hover:underline cursor-pointer">Hapus</button>
							</form>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
