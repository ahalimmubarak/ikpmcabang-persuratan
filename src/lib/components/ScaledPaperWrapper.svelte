<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		paperSize = 'A4',
		children
	}: {
		paperSize?: 'A4' | 'F4';
		children: Snippet;
	} = $props();

	let containerEl = $state<HTMLDivElement | null>(null);
	let paperEl = $state<HTMLDivElement | null>(null);
	let containerWidth = $state(0);
	let paperHeight = $state(0);

	// Lebar kertas pada 96 DPI: A4 (210mm ~ 794px), F4 (215mm ~ 813px)
	const naturalWidth = $derived(paperSize === 'F4' ? 813 : 794);
	const scale = $derived(
		containerWidth > 0 && containerWidth < naturalWidth ? containerWidth / naturalWidth : 1
	);

	$effect(() => {
		if (!containerEl && !paperEl) return;
		const ro = new ResizeObserver(() => {
			if (containerEl) containerWidth = containerEl.clientWidth;
			if (paperEl) paperHeight = paperEl.offsetHeight;
		});
		if (containerEl) ro.observe(containerEl);
		if (paperEl) ro.observe(paperEl);
		return () => ro.disconnect();
	});
</script>

<div bind:this={containerEl} class="w-full overflow-hidden">
	<div
		class="mx-auto"
		style="
			width: {Math.round(naturalWidth * scale)}px;
			height: {paperHeight > 0 ? `${Math.round(paperHeight * scale)}px` : 'auto'};
		"
	>
		<div
			bind:this={paperEl}
			style="
				width: {naturalWidth}px;
				transform: scale({scale});
				transform-origin: top left;
			"
		>
			{@render children()}
		</div>
	</div>
</div>
