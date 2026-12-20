<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { splitKopLines } from '#lib/letter/typography.js';
	import type { ActionData, PageData } from './$types.js';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// Bangun grid kalender sederhana untuk bulan terpilih
	const calendarDays = $derived.by(() => {
		const y = data.yearNum;
		const m = data.monthNum;
		const firstDay = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0=Minggu
		const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
		const cells: Array<{ day: number | null; dateStr: string }> = [];
		for (let i = 0; i < firstDay; i++) cells.push({ day: null, dateStr: '' });
		for (let d = 1; d <= totalDays; d++) {
			const dateStr = `${data.monthParam}-${String(d).padStart(2, '0')}`;
			cells.push({ day: d, dateStr });
		}
		return cells;
	});
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Buku Agenda & Kalender Kegiatan</h1>
			<p class="text-sm text-slate-500 mt-1">Catatan kronologis surat masuk/keluar serta jadwal kegiatan organisasi.</p>
		</div>
		<form method="GET" class="flex items-center gap-2">
			<input name="month" type="month" value={data.monthParam} class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white" />
			<button type="submit" class="rounded-lg bg-slate-800 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-700 transition cursor-pointer">
				Tampilkan
			</button>
		</form>
	</div>

	{#if form?.error}
		<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
	{/if}
	{#if form?.success}
		<div class="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{form.success}</div>
	{/if}

	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
		<!-- Kalender Bulanan Sederhana -->
		<section class="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
			<h2 class="text-base font-semibold text-slate-900 mb-3">Kalender Kegiatan ({data.monthParam})</h2>
			<div class="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 pb-2">
				<div>Min</div><div>Sen</div><div>Sel</div><div>Rab</div><div>Kam</div><div>Jum</div><div>Sab</div>
			</div>
			<div class="grid grid-cols-7 gap-1">
				{#each calendarDays as cell}
					{#if cell.day === null}
						<div class="h-16 bg-slate-50/50 rounded"></div>
					{:else}
						{@const dayEvents = data.monthEvents.filter((e) => e.eventDate === cell.dateStr)}
						<div class="min-h-16 border border-slate-200 rounded p-1 text-left bg-white">
							<div class="text-xs font-semibold text-slate-700">{cell.day}</div>
							{#each dayEvents as ev}
								<div class="mt-0.5 rounded bg-blue-100 px-1 py-0.5 text-[10px] text-blue-900 truncate" title={ev.title}>
									{ev.title}
								</div>
							{/each}
						</div>
					{/if}
				{/each}
			</div>
		</section>

		<!-- Tambah Agenda Manual -->
		<section class="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5">
			<h2 class="text-base font-semibold text-slate-900 mb-3">Tambah Agenda Kegiatan</h2>
			<form method="POST" action="?/addEvent" use:enhance class="space-y-3">
				<div>
					<label for="ev-title" class="block text-xs font-medium text-slate-700 mb-1">Nama Kegiatan</label>
					<input id="ev-title" name="title" type="text" required class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
				</div>
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="ev-date" class="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
						<input id="ev-date" name="eventDate" type="date" required class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
					</div>
					<div>
						<label for="ev-time" class="block text-xs font-medium text-slate-700 mb-1">Waktu</label>
						<input id="ev-time" name="startTime" type="text" placeholder="09.00 WIB" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
					</div>
				</div>
				<div>
					<label for="ev-loc" class="block text-xs font-medium text-slate-700 mb-1">Tempat</label>
					<input id="ev-loc" name="location" type="text" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
				</div>
				<button type="submit" class="w-full rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
					Simpan Agenda
				</button>
			</form>
		</section>
	</div>

	<!-- Buku Agenda Kronologis Surat -->
	<section class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
		<div class="px-5 py-4 border-b border-slate-200">
			<h2 class="text-base font-semibold text-slate-900">Buku Agenda Surat ({data.monthParam})</h2>
		</div>
		<table class="w-full text-sm text-left border-collapse">
			<thead>
				<tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
					<th class="px-4 py-3">Tanggal</th>
					<th class="px-4 py-3">Arah</th>
					<th class="px-4 py-3">Nomor Surat</th>
					<th class="px-4 py-3">Perihal</th>
					<th class="px-4 py-3">Pengirim/Tujuan</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.agendaLetters.length === 0}
					<tr><td colspan="5" class="px-4 py-6 text-center text-slate-500">Belum ada surat pada bulan ini.</td></tr>
				{:else}
					{#each data.agendaLetters as row}
						<tr class="hover:bg-slate-50">
							<td class="px-4 py-2.5 whitespace-nowrap">{formatMasehiIndonesia(row.dateMasehi)}</td>
							<td class="px-4 py-2.5">
								<span class="rounded px-2 py-0.5 text-xs font-medium {row.direction === 'incoming' ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-900'}">
									{row.direction === 'incoming' ? 'Masuk' : 'Keluar'}
								</span>
							</td>
							<td class="px-4 py-2.5 font-mono text-xs">{row.letterNumber || '(Draf)'}</td>
							<td class="px-4 py-2.5 font-medium">{splitKopLines(row.subject).join(' ')}</td>
							<td class="px-4 py-2.5 text-slate-600">{splitKopLines(row.party).join(' ')}</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</section>
</div>
