<script lang="ts">
	import type { PageData } from './$types.js';
	import Pagination from '#lib/components/Pagination.svelte';

	let { data }: { data: PageData } = $props();
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Log Aktivitas</h1>
			<p class="text-sm text-slate-500 mt-1">Catatan audit seluruh aksi sistem (bersifat permanen, tidak dapat diubah atau dihapus).</p>
		</div>
		<a
			href="/api/logs/export-excel"
			class="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600"
		>
			Ekspor Log ke Excel
		</a>
	</div>

	<form method="GET" class="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
		<div class="flex-1 min-w-52">
			<label for="log-q" class="block text-xs font-medium text-slate-600 mb-1">Cari Ringkasan</label>
			<input id="log-q" name="q" type="text" value={data.q} placeholder="Kata kunci..." class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
		</div>
		<div>
			<label for="log-act" class="block text-xs font-medium text-slate-600 mb-1">Jenis Aksi</label>
			<input id="log-act" name="action" type="text" value={data.actionFilter} placeholder="mis. LOGIN, EXPORT_PDF" class="w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
		</div>
		<button type="submit" class="rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700 transition cursor-pointer">
			Filter
		</button>
		{#if data.q || data.actionFilter}
			<a href="/log-aktivitas" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
				Reset
			</a>
		{/if}
	</form>

	<div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">Waktu (WIB)</th>
					<th class="px-4 py-3">Aksi</th>
					<th class="px-4 py-3">Objek</th>
					<th class="px-4 py-3">Ringkasan Perubahan</th>
					<th class="px-4 py-3">IP</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.logs as log}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-2.5 text-xs text-slate-600 whitespace-nowrap">
							{new Date(log.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}
						</td>
						<td class="px-4 py-2.5 font-mono text-xs font-medium text-blue-900">{log.action}</td>
						<td class="px-4 py-2.5 text-xs text-slate-600">{log.entityType}{log.entityId ? `#${log.entityId}` : ''}</td>
						<td class="px-4 py-2.5 text-slate-800">{log.summary}</td>
						<td class="px-4 py-2.5 font-mono text-xs text-slate-500">{log.ipAddress || '-'}</td>
					</tr>
				{/each}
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
