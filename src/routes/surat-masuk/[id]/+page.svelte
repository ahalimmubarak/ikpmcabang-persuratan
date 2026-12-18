<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import type { ActionData, PageData } from './$types.js';
	import { ArrowLeft } from '@lucide/svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const summary = $derived((data.letter.contentJson as { summary?: string } | null)?.summary || '');
	const reportedDateInput = $derived(
		data.tracking?.reportedAt ? new Date(data.tracking.reportedAt).toISOString().slice(0, 10) : ''
	);
</script>

<div class="space-y-6 max-w-4xl">
	<div>
		<a href="/surat-masuk" class="inline-flex items-center gap-1.5 text-xs text-blue-900 hover:underline">
			<ArrowLeft class="w-3.5 h-3.5" />
			<span>Kembali ke Surat Masuk</span>
		</a>
		<div class="flex flex-wrap items-center gap-3 mt-1">
			<h1 class="text-2xl font-semibold text-slate-900">Detail Surat Masuk</h1>
			<span class="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-mono font-semibold text-blue-900">
				{data.tracking?.agendaNumber || '-'}
			</span>
		</div>
	</div>

	{#if form?.error}
		<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
	{/if}
	{#if form?.success}
		<div class="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{form.success}</div>
	{/if}

	<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
		<!-- Info Surat -->
		<section class="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-sm">
			<h2 class="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">Informasi Surat</h2>
			<dl class="space-y-2">
				<div>
					<dt class="text-xs text-slate-500">Nomor Surat Asal</dt>
					<dd class="font-mono font-medium text-slate-900">{data.letter.letterNumber}</dd>
				</div>
				<div>
					<dt class="text-xs text-slate-500">Tanggal Surat</dt>
					<dd class="text-slate-800">{formatMasehiIndonesia(data.letter.dateMasehi)}</dd>
				</div>
				<div>
					<dt class="text-xs text-slate-500">Pengirim</dt>
					<dd class="font-medium text-slate-900">{data.letter.party}</dd>
				</div>
				<div>
					<dt class="text-xs text-slate-500">Perihal</dt>
					<dd class="font-medium text-slate-900">{data.letter.subject}</dd>
				</div>
				<div>
					<dt class="text-xs text-slate-500">Lampiran</dt>
					<dd class="text-slate-800">{data.letter.attachment}</dd>
				</div>
				{#if summary}
					<div>
						<dt class="text-xs text-slate-500">Ringkasan</dt>
						<dd class="text-slate-700 whitespace-pre-line">{summary}</dd>
					</div>
				{/if}
			</dl>
		</section>

		<!-- Pelaporan ke Ketua -->
		<section class="bg-white rounded-xl border border-slate-200 p-5">
			<h2 class="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">Pelaporan & Arahan Ketua</h2>
			<form method="POST" action="?/updateTracking" use:enhance class="mt-4 space-y-4">
				<div>
					<label for="st-select" class="block text-xs font-medium text-slate-700 mb-1">Status Alur Surat</label>
					<select id="st-select" name="status" value={data.letter.status} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
						<option value="received">Diterima</option>
						<option value="reported">Sudah Dilaporkan ke Ketua</option>
						<option value="followed_up">Ditindaklanjuti</option>
						<option value="completed">Selesai</option>
					</select>
				</div>
				<div>
					<label for="rep-date" class="block text-xs font-medium text-slate-700 mb-1">Tanggal Pelaporan ke Ketua</label>
					<input id="rep-date" name="reportedAt" type="date" value={reportedDateInput} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
				</div>
				<div>
					<label for="ch-notes" class="block text-xs font-medium text-slate-700 mb-1">Catatan/Arahan Ketua</label>
					<textarea id="ch-notes" name="chairmanNotes" rows="4" placeholder="Catat disposisi atau arahan dari Ketua Pimpinan Cabang..." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">{data.tracking?.chairmanNotes ?? ''}</textarea>
				</div>
				<button type="submit" class="w-full rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
					Simpan Status & Arahan
				</button>
			</form>
		</section>
	</div>

	<!-- Berkas Scan -->
	<section class="bg-white rounded-xl border border-slate-200 p-5">
		<h2 class="text-base font-semibold text-slate-900">Berkas Scan Surat Masuk</h2>
		<form method="POST" action="?/uploadScan" enctype="multipart/form-data" use:enhance class="mt-3 flex flex-wrap items-center gap-3">
			<input name="scanFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" required class="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 py-2 file:text-xs file:font-medium" />
			<button type="submit" class="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer">
				Unggah Scan
			</button>
		</form>

		{#if data.files.length > 0}
			<div class="mt-4 space-y-3">
				{#each data.files as f}
					<div class="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50">
						<span class="text-sm text-slate-800 truncate">{f.originalName} ({Math.round(f.sizeBytes / 1024)} KB)</span>
						<div class="flex gap-3 shrink-0">
							<a href="/api/files/{f.id}" target="_blank" class="text-xs font-medium text-blue-900 hover:underline">Buka</a>
							<a href="/api/files/{f.id}?download=1" class="text-xs font-medium text-slate-600 hover:underline">Unduh</a>
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<p class="mt-3 text-xs text-slate-500">Belum ada scan yang diunggah.</p>
		{/if}
	</section>
</div>
