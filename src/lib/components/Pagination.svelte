<script lang="ts">
	import { page } from '$app/state';
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';

	let {
		currentPage,
		totalPages,
		totalItems,
		perPage = 25
	}: {
		currentPage: number;
		totalPages: number;
		totalItems: number;
		perPage?: number;
	} = $props();

	function buildPageUrl(targetPage: number): string {
		const params = new URLSearchParams(page.url.search);
		if (targetPage <= 1) {
			params.delete('page');
		} else {
			params.set('page', String(targetPage));
		}
		const qs = params.toString();
		return qs ? `${page.url.pathname}?${qs}` : page.url.pathname;
	}

	const startItem = $derived(totalItems === 0 ? 0 : (currentPage - 1) * perPage + 1);
	const endItem = $derived(Math.min(currentPage * perPage, totalItems));
</script>

{#if totalItems > 0}
	<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-600">
		<div>
			Menampilkan <strong>{startItem}–{endItem}</strong> dari <strong>{totalItems}</strong> data
		</div>
		{#if totalPages > 1}
			<div class="flex items-center gap-1.5">
				{#if currentPage > 1}
					<a
						href={buildPageUrl(currentPage - 1)}
						class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
					>
						<ChevronLeft class="w-3.5 h-3.5" />
						<span>Sebelumnya</span>
					</a>
				{:else}
					<span class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-slate-400">
						<ChevronLeft class="w-3.5 h-3.5" />
						<span>Sebelumnya</span>
					</span>
				{/if}

				<span class="px-2 font-medium text-slate-700">
					Hal. {currentPage} / {totalPages}
				</span>

				{#if currentPage < totalPages}
					<a
						href={buildPageUrl(currentPage + 1)}
						class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
					>
						<span>Berikutnya</span>
						<ChevronRight class="w-3.5 h-3.5" />
					</a>
				{:else}
					<span class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-slate-400">
						<span>Berikutnya</span>
						<ChevronRight class="w-3.5 h-3.5" />
					</span>
				{/if}
			</div>
		{/if}
	</div>
{/if}
