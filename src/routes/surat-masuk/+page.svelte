<script lang="ts">
	import type { PageData } from './$types.js';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { Plus, Filter } from '@lucide/svelte';
	import Pagination from '#lib/components/Pagination.svelte';

	let { data }: { data: PageData } = $props();

	function statusInfo(status: string) {
		switch (status) {
			case 'reported':
				return { label: 'Sudah Dilaporkan ke Ketua', cls: 'bg-blue-50 text-blue-800 border-blue-200' };
			case 'followed_up':
				return { label: 'Ditindaklanjuti', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
			case 'completed':
				return { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
			default:
				return { label: 'Diterima', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Surat Masuk</h1>
			<p class="text-sm text-slate-500 mt-1">Catat surat masuk, unggah scan, dan pantau pelaporan serta arahan Ketua.</p>
		</div>
		<a
			href="/surat-masuk/buat"
			class="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
		>
			<Plus class="w-4 h-4" />
			<span>Catat Surat Masuk</span>
		</a>
	</div>

	<form method="GET" class="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
		<div class="flex-1 min-w-[200px]">
			<label for="sm-q" class="block text-xs font-medium text-slate-600 mb-1">Cari Surat</label>
			<input
				id="sm-q"
				name="q"
				type="text"
				value={data.q}
				placeholder="No. agenda, no. surat asal, perihal, atau pengirim..."
				class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
			/>
		</div>
		<div>
			<label for="sm-status" class="block text-xs font-medium text-slate-600 mb-1">Status Pelaporan</label>
			<select id="sm-status" name="status" value={data.statusFilter} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white">
				<option value="">Semua Status</option>
				<option value="received">Diterima</option>
				<option value="reported">Sudah Dilaporkan ke Ketua</option>
				<option value="followed_up">Ditindaklanjuti</option>
				<option value="completed">Selesai</option>
			</select>
		</div>
		<button type="submit" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 cursor-pointer">
			<Filter class="w-3.5 h-3.5" />
			<span>Filter</span>
		</button>
		{#if data.q || data.statusFilter}
			<a href="/surat-masuk" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
				Reset
			</a>
		{/if}
	</form>

	<div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">No. Agenda</th>
					<th class="px-4 py-3">No. Surat Asal</th>
					<th class="px-4 py-3">Tgl. Surat</th>
					<th class="px-4 py-3">Pengirim</th>
					<th class="px-4 py-3">Perihal</th>
					<th class="px-4 py-3">Status</th>
					<th class="px-4 py-3 text-right">Aksi</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.letters.length === 0}
					<tr>
						<td colspan="7" class="px-4 py-8 text-center text-slate-500">
							Belum ada surat masuk tercatat.
						</td>
					</tr>
				{:else}
					{#each data.letters as item}
						{@const st = statusInfo(item.status)}
						<tr class="hover:bg-slate-50/70">
							<td class="px-4 py-3 font-mono text-xs font-semibold text-blue-900">{item.agendaNumber || '-'}</td>
							<td class="px-4 py-3 font-mono text-xs text-slate-700">{item.letterNumber || '-'}</td>
							<td class="px-4 py-3 text-slate-600 whitespace-nowrap">{formatMasehiIndonesia(item.dateMasehi)}</td>
							<td class="px-4 py-3 text-slate-800">{item.party}</td>
							<td class="px-4 py-3 font-medium text-slate-900">{item.subject}</td>
							<td class="px-4 py-3">
								<span class="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium {st.cls}">
									{st.label}
								</span>
							</td>
							<td class="px-4 py-3 text-right">
								<a href="/surat-masuk/{item.id}" class="text-blue-900 hover:underline font-medium text-xs">
									Detail/Lapor
								</a>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
		<Pagination
			currentPage={data.pagination.currentPage}
			totalPages={data.pagination.totalPages}
			totalItems={data.pagination.totalItems}
			perPage={data.pagination.perPage}
		/>
	</div>
</div>
