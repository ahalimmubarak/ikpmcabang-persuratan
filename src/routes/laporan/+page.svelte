<script lang="ts">
	import type { PageData } from './$types.js';
	import { FileSpreadsheet, FileText, Filter } from '@lucide/svelte';

	let { data }: { data: PageData } = $props();

	const exportQuery = $derived(
		`year=${data.year}${data.month ? `&month=${data.month}` : ''}`
	);
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Laporan & Rekap Persuratan</h1>
			<p class="text-sm text-slate-500 mt-1">Rekap bulanan dan tahunan surat masuk serta surat keluar per jenis.</p>
		</div>
		<div class="flex gap-2">
			<a
				href="/api/reports/export-excel?{exportQuery}"
				class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-600"
			>
				<FileSpreadsheet class="w-3.5 h-3.5" />
				<span>Ekspor Excel (.xlsx)</span>
			</a>
			<a
				href="/api/reports/export-pdf?{exportQuery}"
				target="_blank"
				class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
			>
				<FileText class="w-3.5 h-3.5" />
				<span>Ekspor PDF</span>
			</a>
		</div>
	</div>

	<form method="GET" class="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
		<div>
			<label for="rep-year" class="block text-xs font-medium text-slate-600 mb-1">Tahun</label>
			<input id="rep-year" name="year" type="number" min="2000" max="2100" value={data.year} class="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
		</div>
		<div>
			<label for="rep-month" class="block text-xs font-medium text-slate-600 mb-1">Bulan (opsional)</label>
			<select id="rep-month" name="month" value={data.month ?? ''} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white">
				<option value="">Setahun Penuh</option>
				<option value="1">Januari</option>
				<option value="2">Februari</option>
				<option value="3">Maret</option>
				<option value="4">April</option>
				<option value="5">Mei</option>
				<option value="6">Juni</option>
				<option value="7">Juli</option>
				<option value="8">Agustus</option>
				<option value="9">September</option>
				<option value="10">Oktober</option>
				<option value="11">November</option>
				<option value="12">Desember</option>
			</select>
		</div>
		<button type="submit" class="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
			<Filter class="w-3.5 h-3.5" />
			<span>Tampilkan Rekap</span>
		</button>
	</form>

	<div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">Kategori/Jenis Surat</th>
					<th class="px-4 py-3 text-right">Surat Masuk</th>
					<th class="px-4 py-3 text-right">Surat Keluar (Aktif)</th>
					<th class="px-4 py-3 text-right">Dibatalkan</th>
					<th class="px-4 py-3 text-right">Total</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.report.rows.length === 0}
					<tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">Belum ada data pada periode ini.</td></tr>
				{:else}
					{#each data.report.rows as row}
						<tr class="hover:bg-slate-50">
							<td class="px-4 py-3 font-medium text-slate-900">{row.category}</td>
							<td class="px-4 py-3 text-right">{row.incomingCount}</td>
							<td class="px-4 py-3 text-right">{row.outgoingCount}</td>
							<td class="px-4 py-3 text-right text-red-700">{row.cancelledCount}</td>
							<td class="px-4 py-3 text-right font-semibold">{row.total}</td>
						</tr>
					{/each}
					<tr class="bg-slate-50 font-semibold border-t-2 border-slate-200">
						<td class="px-4 py-3">TOTAL</td>
						<td class="px-4 py-3 text-right">{data.report.totals.incomingCount}</td>
						<td class="px-4 py-3 text-right">{data.report.totals.outgoingCount}</td>
						<td class="px-4 py-3 text-right text-red-700">{data.report.totals.cancelledCount}</td>
						<td class="px-4 py-3 text-right">{data.report.totals.total}</td>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>
</div>
