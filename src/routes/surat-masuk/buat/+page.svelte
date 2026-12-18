<script lang="ts">
	import { enhance } from '$app/forms';
	import { todayIsoJakarta } from '#lib/utils/date.js';
	import type { ActionData } from './$types.js';
	import { ArrowLeft } from '@lucide/svelte';

	let { form }: { form: ActionData } = $props();
</script>

<div class="max-w-3xl space-y-6">
	<div>
		<a href="/surat-masuk" class="inline-flex items-center gap-1.5 text-xs text-blue-900 hover:underline">
			<ArrowLeft class="w-3.5 h-3.5" />
			<span>Kembali ke Surat Masuk</span>
		</a>
		<h1 class="text-2xl font-semibold text-slate-900 mt-1">Catat Surat Masuk</h1>
		<p class="text-sm text-slate-500 mt-0.5">Nomor agenda akan dibuat otomatis oleh sistem.</p>
	</div>

	{#if form?.error}
		<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
	{/if}

	<form method="POST" enctype="multipart/form-data" use:enhance class="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label for="originNumber" class="block text-sm font-medium text-slate-700 mb-1">Nomor Surat Asal</label>
				<input id="originNumber" name="originNumber" type="text" required placeholder="Contoh: 045/PAN-ACARA/XII/2026" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="dateMasehi" class="block text-sm font-medium text-slate-700 mb-1">Tanggal Surat Asal</label>
				<input id="dateMasehi" name="dateMasehi" type="date" required value={todayIsoJakarta()} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label for="sender" class="block text-sm font-medium text-slate-700 mb-1">Pengirim/Instansi</label>
				<input id="sender" name="sender" type="text" required placeholder="Nama pengirim atau lembaga" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="attachment" class="block text-sm font-medium text-slate-700 mb-1">Lampiran</label>
				<input id="attachment" name="attachment" type="text" value="-" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
		</div>

		<div>
			<label for="subject" class="block text-sm font-medium text-slate-700 mb-1">Perihal</label>
			<input id="subject" name="subject" type="text" required placeholder="Ringkasan perihal surat" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
		</div>

		<div>
			<label for="summary" class="block text-sm font-medium text-slate-700 mb-1">Ringkasan Isi (opsional)</label>
			<textarea id="summary" name="summary" rows="3" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label for="scanFile" class="block text-sm font-medium text-slate-700 mb-1">Upload Scan Surat (PDF/Gambar)</label>
				<input id="scanFile" name="scanFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 py-2 file:text-xs file:font-medium" />
			</div>
			<div>
				<label for="tags" class="block text-sm font-medium text-slate-700 mb-1">Tag Arsip (pisahkan koma)</label>
				<input id="tags" name="tags" type="text" placeholder="undangan, eksternal" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
		</div>

		<div class="pt-3 border-t border-slate-100 flex justify-end">
			<button type="submit" class="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
				Simpan Surat Masuk
			</button>
		</div>
	</form>
</div>
