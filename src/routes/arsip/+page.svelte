<script lang="ts">
	import type { PageData } from './$types.js';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { splitKopLines } from '#lib/letter/typography.js';
	import Pagination from '#lib/components/Pagination.svelte';

	let { data }: { data: PageData } = $props();
	const hasActiveFilter = $derived(
		Boolean(
			data.filters.q ||
				data.filters.direction ||
				data.filters.typeId ||
				data.filters.dateFrom ||
				data.filters.dateTo ||
				data.filters.tag
		)
	);
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Arsip Digital & Pencarian</h1>
		<p class="text-sm text-slate-500 mt-1">
			Telusuri seluruh surat masuk, surat keluar, dan berkas scan terautentikasi.
		</p>
	</div>

	<form method="GET" class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
		<div class="lg:col-span-2">
			<label for="ar-q" class="block text-xs font-medium text-slate-600 mb-1">Kata Kunci (Nomor/Perihal/Pihak/Tag)</label>
			<input id="ar-q" name="q" type="text" value={data.filters.q} placeholder="Cari surat..." class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
		</div>
		<div>
			<label for="ar-dir" class="block text-xs font-medium text-slate-600 mb-1">Arah Surat</label>
			<select id="ar-dir" name="direction" value={data.filters.direction} class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white">
				<option value="">Semua</option>
				<option value="incoming">Surat Masuk</option>
				<option value="outgoing">Surat Keluar</option>
			</select>
		</div>
		<div>
			<label for="ar-type" class="block text-xs font-medium text-slate-600 mb-1">Jenis</label>
			<select id="ar-type" name="type" value={data.filters.typeId || ''} class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white">
				<option value="">Semua Jenis</option>
				{#each data.types as t}
					<option value={t.id}>{t.code} - {t.name}</option>
				{/each}
			</select>
		</div>
		<div>
			<label for="ar-from" class="block text-xs font-medium text-slate-600 mb-1">Dari Tanggal</label>
			<input id="ar-from" name="from" type="date" value={data.filters.dateFrom} class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
		</div>
		<div class="flex gap-2">
			<div class="flex-1">
				<label for="ar-to" class="block text-xs font-medium text-slate-600 mb-1">Sampai</label>
				<input id="ar-to" name="to" type="date" value={data.filters.dateTo} class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
			</div>
			<button type="submit" class="self-end rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
				Cari
			</button>
			{#if hasActiveFilter}
				<a href="/arsip" class="self-end rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">
					Reset
				</a>
			{/if}
		</div>
	</form>

	<div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">Arah</th>
					<th class="px-4 py-3">Nomor Surat</th>
					<th class="px-4 py-3">Tanggal</th>
					<th class="px-4 py-3">Perihal & Tag</th>
					<th class="px-4 py-3">Pengirim/Tujuan</th>
					<th class="px-4 py-3">Berkas Scan</th>
					<th class="px-4 py-3 text-right">Detail</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.items.length === 0}
					<tr>
						<td colspan="7" class="px-4 py-8 text-center text-slate-500">Tidak ada arsip yang sesuai filter.</td>
					</tr>
				{:else}
					{#each data.items as item}
						{@const files = data.filesMap[item.id] ?? []}
						<tr class="hover:bg-slate-50/70">
							<td class="px-4 py-3">
								<span class="rounded px-2 py-0.5 text-xs font-medium {item.direction === 'incoming' ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-900'}">
									{item.direction === 'incoming' ? 'Masuk' : 'Keluar'}
								</span>
							</td>
							<td class="px-4 py-3 font-mono text-xs">{item.letterNumber || '(Draf)'}</td>
							<td class="px-4 py-3 text-slate-600 whitespace-nowrap">{formatMasehiIndonesia(item.dateMasehi)}</td>
							<td class="px-4 py-3">
								<div class="font-medium text-slate-900">{splitKopLines(item.subject).join(' ')}</div>
								{#if item.tags}
									<div class="text-xs text-slate-500 mt-0.5">Tag: {item.tags}</div>
								{/if}
							</td>
							<td class="px-4 py-3 text-slate-700">{splitKopLines(item.party).join(' ')}</td>
							<td class="px-4 py-3">
								{#if files.length === 0}
									<span class="text-xs text-slate-500">-</span>
								{:else}
									<div class="flex flex-col gap-1">
										{#each files as f}
											<a href="/api/files/{f.id}" target="_blank" class="text-xs text-blue-900 hover:underline truncate max-w-40">
												{f.originalName}
											</a>
										{/each}
									</div>
								{/if}
							</td>
							<td class="px-4 py-3 text-right whitespace-nowrap">
								{#if item.direction === 'outgoing' && (item.status === 'final' || item.status === 'cancelled')}
									<div class="inline-flex items-center gap-3">
										<a href="/surat-keluar/{item.id}?mode=preview" class="text-xs font-medium text-blue-900 hover:underline">
											Lihat
										</a>
										<a href="/surat-keluar/{item.id}" class="text-xs font-medium text-slate-700 hover:underline">
											Edit
										</a>
									</div>
								{:else}
									<a
										href={item.direction === 'incoming' ? `/surat-masuk/${item.id}` : `/surat-keluar/${item.id}`}
										class="text-xs font-medium text-blue-900 hover:underline"
									>
										{item.direction === 'incoming' ? 'Buka' : 'Edit'}
									</a>
								{/if}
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
