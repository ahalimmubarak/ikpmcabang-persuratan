<script lang="ts">
	import type { PageData } from './$types.js';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { splitKopLines } from '#lib/letter/typography.js';
	import { Plus, Filter } from '@lucide/svelte';

	let { data }: { data: PageData } = $props();

	function statusBadge(status: string) {
		switch (status) {
			case 'final':
				return { label: 'Final', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
			case 'cancelled':
				return { label: 'Dibatalkan', cls: 'bg-red-50 text-red-700 border-red-200' };
			default:
				return { label: 'Draf', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Surat Keluar</h1>
			<p class="text-sm text-slate-500 mt-1">Buat, kelola, dan terbitkan nomor surat keluar resmi organisasi.</p>
		</div>
		<a
			href="/surat-keluar/buat"
			class="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
		>
			<Plus class="w-4 h-4" />
			<span>Buat Surat Keluar</span>
		</a>
	</div>

	<form method="GET" class="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
		<div>
			<label for="f-status" class="block text-xs font-medium text-slate-600 mb-1">Status</label>
			<select id="f-status" name="status" value={data.statusFilter} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white">
				<option value="">Semua Status</option>
				<option value="draft">Draf</option>
				<option value="final">Final</option>
				<option value="cancelled">Dibatalkan</option>
			</select>
		</div>
		<div>
			<label for="f-type" class="block text-xs font-medium text-slate-600 mb-1">Jenis Surat</label>
			<select id="f-type" name="type" value={data.typeFilter || ''} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white">
				<option value="">Semua Jenis</option>
				{#each data.types as t}
					<option value={t.id}>{t.code} - {t.name}</option>
				{/each}
			</select>
		</div>
		<button type="submit" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 cursor-pointer">
			<Filter class="w-3.5 h-3.5" />
			<span>Filter</span>
		</button>
	</form>

	<div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">Nomor Surat</th>
					<th class="px-4 py-3">Tanggal</th>
					<th class="px-4 py-3">Jenis</th>
					<th class="px-4 py-3">Perihal</th>
					<th class="px-4 py-3">Tujuan</th>
					<th class="px-4 py-3">Status</th>
					<th class="px-4 py-3 text-right">Aksi</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.letters.length === 0}
					<tr>
						<td colspan="7" class="px-4 py-8 text-center text-slate-500">
							Belum ada surat keluar. Klik <strong>+ Buat Surat Keluar</strong> untuk memulai.
						</td>
					</tr>
				{:else}
					{#each data.letters as item}
						{@const badge = statusBadge(item.status)}
						<tr class="hover:bg-slate-50/70">
							<td class="px-4 py-3 font-mono text-xs font-medium text-slate-900">
								{item.letterNumber || '(Belum bernomor)'}
							</td>
							<td class="px-4 py-3 text-slate-600 whitespace-nowrap">{formatMasehiIndonesia(item.dateMasehi)}</td>
							<td class="px-4 py-3 text-slate-700">{item.typeName || '-'}</td>
							<td class="px-4 py-3 font-medium text-slate-900">{splitKopLines(item.subject).join(' ')}</td>
							<td class="px-4 py-3 text-slate-600">{splitKopLines(item.party).join(' ')}</td>
							<td class="px-4 py-3">
								<span class="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium {badge.cls}">
									{badge.label}
								</span>
							</td>
							<td class="px-4 py-3 text-right">
								<a href="/surat-keluar/{item.id}" class="text-blue-900 hover:underline font-medium text-xs">
									Buka
								</a>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>
</div>
