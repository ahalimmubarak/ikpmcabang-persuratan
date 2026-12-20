<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types.js';
	import { Download } from '@lucide/svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let restoring = $state(false);
</script>

<div class="max-w-3xl space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Backup & Restore Data</h1>
		<p class="text-sm text-slate-500 mt-1">
			Unduh cadangan lengkap database MySQL dan folder berkas upload dalam satu file ZIP.
		</p>
	</div>

	{#if data.isOverdue}
		<div class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
			<strong>Pengingat:</strong>
			{data.lastBackupAt
				? 'Sudah lebih dari 7 hari sejak backup terakhir. Segera unduh cadangan terbaru.'
				: 'Belum ada catatan backup yang diunduh.'}
		</div>
	{/if}

	{#if form?.error}
		<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
	{/if}
	{#if form?.success}
		<div class="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{form.success}</div>
	{/if}

	<section class="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
		<h2 class="text-lg font-semibold text-slate-900">Unduh Backup Lengkap (.zip)</h2>
		<p class="text-sm text-slate-600">
			Backup terakhir:
			<strong>
				{data.lastBackupAt
					? new Date(data.lastBackupAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
					: 'Belum pernah'}
			</strong>
		</p>
		<p class="text-xs text-slate-500">
			Catatan: Di server Coolify, aktifkan juga <em>Scheduled Backup</em> bawaan resource MySQL sebagai lapisan cadangan otomatis tambahan.
		</p>
		<a
			href="/api/backup/download"
			class="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
		>
			<Download class="w-4 h-4" />
			<span>Unduh Backup ZIP Sekarang</span>
		</a>
	</section>

	<section class="bg-white rounded-xl border border-red-200 p-6 space-y-4">
		<h2 class="text-lg font-semibold text-red-800">Restore dari Backup (.zip)</h2>
		<p class="text-sm text-slate-600">
			<strong>Peringatan:</strong> Restore akan menimpa seluruh data database dan berkas upload saat ini dengan isi file backup.
		</p>

		<form
			method="POST"
			action="?/restore"
			enctype="multipart/form-data"
			use:enhance={({ cancel }) => {
				if (!confirm('Yakin ingin menimpa seluruh database dan berkas saat ini dengan file backup?')) {
					cancel();
					return;
				}
				restoring = true;
				return async ({ update }) => {
					try {
						await update();
					} finally {
						restoring = false;
					}
				};
			}}
			class="space-y-4"
		>
			<div>
				<label for="backupZip" class="block text-xs font-medium text-slate-700 mb-1">Pilih File Backup (.zip)</label>
				<input id="backupZip" name="backupZip" type="file" accept=".zip,application/zip" required class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 py-2 file:text-xs font-medium" />
			</div>
			<label class="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
				<input type="checkbox" name="confirmCheck" required class="mt-0.5" />
				<span>Saya memahami bahwa proses restore akan menimpa data yang ada saat ini.</span>
			</label>
			<div>
				<label for="confirmText" class="block text-xs font-medium text-slate-700 mb-1">Ketik <strong>RESTORE</strong> untuk konfirmasi</label>
				<input id="confirmText" name="confirmText" type="text" required placeholder="RESTORE" class="w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono" />
			</div>
			<button
				type="submit"
				disabled={restoring}
				class="rounded-lg bg-red-700 px-5 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60 cursor-pointer"
			>
				{restoring ? 'Memulihkan data...' : 'Jalankan Restore'}
			</button>
		</form>
	</section>
</div>
