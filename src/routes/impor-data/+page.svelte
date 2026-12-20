<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types.js';

	let { form }: { form: ActionData } = $props();
	let previewing = $state(false);
	let committing = $state(false);
</script>

<div class="space-y-6 max-w-5xl">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Impor Data Lama (Excel/CSV)</h1>
			<p class="text-sm text-slate-500 mt-1">Impor buku agenda lama ke dalam arsip digital dengan pratinjau sebelum disimpan.</p>
		</div>
		<a
			href="/api/import/template"
			class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
		>
			Unduh Template Excel (.xlsx)
		</a>
	</div>

	{#if form?.error}
		<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
	{/if}
	{#if form?.success}
		<div class="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{form.success}</div>
	{/if}

	<form
		method="POST"
		action="?/preview"
		enctype="multipart/form-data"
		use:enhance={() => {
			previewing = true;
			return async ({ update }) => {
				try {
					await update();
				} finally {
					previewing = false;
				}
			};
		}}
		class="bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap items-center gap-4"
	>
		<input name="importFile" type="file" accept=".xlsx,.csv" required class="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 py-2 file:text-xs file:font-medium" />
		<button
			type="submit"
			disabled={previewing}
			class="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
		>
			{previewing ? 'Memproses...' : 'Unggah & Pratinjau'}
		</button>
	</form>

	{#if form?.previewRows}
		{@const validCount = form.previewRows.filter((r) => !r.error).length}
		<div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
			<div class="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
				<div class="text-sm">
					Pratinjau: <strong>{form.previewRows.length}</strong> baris ditemukan (<strong>{validCount}</strong> valid).
				</div>
				{#if validCount > 0}
					<form
						method="POST"
						action="?/commit"
						use:enhance={() => {
							committing = true;
							return async ({ update }) => {
								try {
									await update();
								} finally {
									committing = false;
								}
							};
						}}
					>
						<input type="hidden" name="rowsJson" value={JSON.stringify(form.previewRows)} />
						<button
							type="submit"
							disabled={committing}
							class="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
						>
							{committing ? 'Menyimpan...' : `Konfirmasi & Simpan ${validCount} Baris Valid`}
						</button>
					</form>
				{/if}
			</div>

			<div class="overflow-x-auto">
				<table class="w-full text-xs text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600 uppercase">
							<th class="px-3 py-2.5">Baris</th>
							<th class="px-3 py-2.5">Arah</th>
							<th class="px-3 py-2.5">Nomor</th>
							<th class="px-3 py-2.5">Tanggal</th>
							<th class="px-3 py-2.5">Perihal</th>
							<th class="px-3 py-2.5">Pengirim/Tujuan</th>
							<th class="px-3 py-2.5">Validasi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each form.previewRows as r}
							<tr class={r.error ? 'bg-red-50/60' : ''}>
								<td class="px-3 py-2">{r.rowNum}</td>
								<td class="px-3 py-2">{r.direction === 'incoming' ? 'Masuk' : 'Keluar'}</td>
								<td class="px-3 py-2 font-mono">{r.letterNumber || '-'}</td>
								<td class="px-3 py-2">{r.dateMasehi || '-'}</td>
								<td class="px-3 py-2">{r.subject}</td>
								<td class="px-3 py-2">{r.party}</td>
								<td class="px-3 py-2">
									{#if r.error}
										<span class="text-red-700 font-medium">{r.error}</span>
									{:else}
										<span class="text-emerald-700 font-medium">Siap Impor</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</div>
