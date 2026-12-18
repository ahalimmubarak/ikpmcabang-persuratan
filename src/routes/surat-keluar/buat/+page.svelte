<script lang="ts">
	import OutgoingLetterEditor from '#lib/components/OutgoingLetterEditor.svelte';
	import type { ActionData, PageData } from './$types.js';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<div class="space-y-4">
	<div class="flex items-center justify-between">
		<div>
			<a href="/surat-keluar" class="text-xs text-blue-900 hover:underline">&larr; Kembali ke Daftar Surat Keluar</a>
			<h1 class="text-2xl font-semibold text-slate-900 mt-1">Buat Surat Keluar</h1>
		</div>
	</div>

	<OutgoingLetterEditor
		org={data.org}
		letterTypes={data.letterTypes}
		sections={data.sections}
		signers={data.signers}
		initialData={{ hijriOffset: data.org?.hijriOffset ?? 0 }}
		errorMsg={form?.error ?? ''}
	/>
</div>
