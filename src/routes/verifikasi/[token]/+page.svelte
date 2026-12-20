<script lang="ts">
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { splitKopLines } from '#lib/letter/typography.js';
	import { ShieldCheck, Ban, Clock, AlertTriangle } from '@lucide/svelte';
	import type { PageData } from './$types.js';

	let { data }: { data: PageData } = $props();
</script>

<div class="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
	<div class="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
		<div class="text-center border-b border-slate-100 pb-4">
			{#if data.appLogoUrl}
				<img src={data.appLogoUrl} alt={data.orgName} class="mx-auto h-14 w-auto object-contain mb-2" />
			{/if}
			<h1 class="text-lg font-semibold text-slate-900">Verifikasi Keaslian Surat</h1>
			{#if data.found && data.org}
				<p class="text-xs text-slate-500 mt-0.5">
					{splitKopLines(data.org.subInstitutionName).join(' ')}
				</p>
			{/if}
		</div>

		{#if !data.found}
			<div class="rounded-lg bg-red-50 border border-red-200 p-4 text-center space-y-1.5">
				<div class="flex justify-center text-red-700">
					<AlertTriangle class="w-6 h-6" />
				</div>
				<p class="text-sm font-semibold text-red-800">Data Surat Tidak Ditemukan</p>
				<p class="text-xs text-red-700">
					Kode verifikasi tidak valid atau surat tidak tercatat di sistem persuratan.
				</p>
			</div>
		{:else}
			{@const st = data.letter.status}
			<div
				class="rounded-lg border p-3.5 flex items-center justify-center gap-2 text-center {st === 'final'
					? 'bg-emerald-50 border-emerald-200 text-emerald-800'
					: st === 'cancelled'
						? 'bg-red-50 border-red-200 text-red-800'
						: 'bg-amber-50 border-amber-200 text-amber-800'}"
			>
				{#if st === 'final'}
					<ShieldCheck class="w-5 h-5 shrink-0" />
				{:else if st === 'cancelled'}
					<Ban class="w-5 h-5 shrink-0" />
				{:else}
					<Clock class="w-5 h-5 shrink-0" />
				{/if}
				<p class="text-sm font-semibold">
					{st === 'final'
						? 'SAH - TERCATAT RESMI DI SISTEM'
						: st === 'cancelled'
							? 'SURAT INI TELAH DIBATALKAN'
							: 'BELUM FINAL (MASIH DRAF)'}
				</p>
			</div>

			<dl class="space-y-2.5 text-sm">
				<div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 border-b border-slate-100 pb-2">
					<dt class="text-xs sm:text-sm text-slate-500 shrink-0">Nomor Surat</dt>
					<dd class="font-mono font-semibold text-slate-900 sm:text-right break-words">{data.letter.letterNumber || '-'}</dd>
				</div>
				<div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 border-b border-slate-100 pb-2">
					<dt class="text-xs sm:text-sm text-slate-500 shrink-0">Jenis Surat</dt>
					<dd class="text-slate-900 sm:text-right break-words">{data.letter.typeName || '-'}</dd>
				</div>
				<div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 border-b border-slate-100 pb-2">
					<dt class="text-xs sm:text-sm text-slate-500 shrink-0">Tanggal</dt>
					<dd class="text-slate-900 sm:text-right">
						{data.letter.dateHijri ? `${data.letter.dateHijri}/` : ''}{formatMasehiIndonesia(data.letter.dateMasehi)}
					</dd>
				</div>
				<div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 border-b border-slate-100 pb-2">
					<dt class="text-xs sm:text-sm text-slate-500 shrink-0">Perihal</dt>
					<dd class="font-medium text-slate-900 sm:text-right break-words">{splitKopLines(data.letter.subject).join(' ')}</dd>
				</div>
				<div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 border-b border-slate-100 pb-2">
					<dt class="text-xs sm:text-sm text-slate-500 shrink-0">Tujuan</dt>
					<dd class="text-slate-900 sm:text-right break-words">{splitKopLines(data.letter.party).join(' ')}</dd>
				</div>
				{#if data.letter.signerNames.length > 0}
					<div class="pt-1">
						<dt class="text-xs sm:text-sm text-slate-500 mb-1">Penandatangan</dt>
						<dd class="text-slate-900 space-y-0.5">
							{#each data.letter.signerNames as s}
								<div class="text-xs font-medium">&bull; {s}</div>
							{/each}
						</dd>
					</div>
				{/if}
			</dl>

			<p class="pt-2 border-t border-slate-100 text-center text-[11px] text-slate-500">
				Hasil verifikasi langsung dari sistem persuratan resmi.
			</p>
		{/if}
	</div>
</div>
