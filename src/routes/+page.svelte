<script lang="ts">
	import type { PageData } from './$types.js';
	import { formatMasehiIndonesia } from '#lib/utils/date.js';
	import { Inbox, Send, AlertCircle, CalendarClock, ArrowRight } from '@lucide/svelte';

	let { data }: { data: PageData } = $props();
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Dashboard Persuratan</h1>
		<p class="text-sm text-slate-500 mt-1">Ringkasan aktivitas persuratan cabang bulan ini.</p>
	</div>

	{#if data.backupReminder}
		<div class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
			<p class="text-sm text-amber-900">
				<strong>Pengingat Backup:</strong>
				{data.lastBackupAt
					? 'Backup terakhir sudah lebih dari 7 hari yang lalu.'
					: 'Anda belum pernah mengunduh backup dari aplikasi.'}
			</p>
			<a href="/backup" class="rounded-lg bg-amber-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700">
				Buka Halaman Backup
			</a>
		</div>
	{/if}

	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
		<div class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between gap-2">
				<p class="text-xs font-medium text-slate-500 uppercase tracking-wide">Surat Masuk Bulan Ini</p>
				<Inbox class="w-4 h-4 text-slate-400 shrink-0" />
			</div>
			<p class="text-3xl font-bold text-slate-900 mt-2">{data.stats.incomingMonth}</p>
		</div>
		<div class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between gap-2">
				<p class="text-xs font-medium text-slate-500 uppercase tracking-wide">Surat Keluar Bulan Ini</p>
				<Send class="w-4 h-4 text-blue-800 shrink-0" />
			</div>
			<p class="text-3xl font-bold text-blue-900 mt-2">{data.stats.outgoingMonth}</p>
		</div>
		<div class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between gap-2">
				<p class="text-xs font-medium text-slate-500 uppercase tracking-wide">Belum Dilaporkan ke Ketua</p>
				<AlertCircle class="w-4 h-4 {data.stats.unreportedCount > 0 ? 'text-amber-600' : 'text-emerald-600'} shrink-0" />
			</div>
			<p class="text-3xl font-bold {data.stats.unreportedCount > 0 ? 'text-amber-700' : 'text-emerald-700'} mt-2">
				{data.stats.unreportedCount}
			</p>
			{#if data.stats.unreportedCount > 0}
				<a href="/surat-masuk?status=received" class="text-xs text-blue-900 hover:underline mt-1 inline-flex items-center gap-1">
					<span>Lihat surat</span>
					<ArrowRight class="w-3.5 h-3.5" />
				</a>
			{/if}
		</div>
		<div class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between gap-2">
				<p class="text-xs font-medium text-slate-500 uppercase tracking-wide">Agenda Terdekat</p>
				<CalendarClock class="w-4 h-4 text-slate-400 shrink-0" />
			</div>
			{#if data.upcomingEvents.length > 0}
				<p class="text-sm font-semibold text-slate-900 mt-2 truncate">{data.upcomingEvents[0].title}</p>
				<p class="text-xs text-slate-500 mt-0.5">{formatMasehiIndonesia(data.upcomingEvents[0].eventDate)}</p>
			{:else}
				<p class="text-sm font-medium text-slate-500 mt-2">Belum ada agenda</p>
			{/if}
		</div>
	</div>

	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<!-- Agenda Terdekat -->
		<section class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between mb-3">
				<h2 class="text-base font-semibold text-slate-900">Agenda Kegiatan Terdekat</h2>
				<a href="/agenda" class="text-xs text-blue-900 hover:underline">Lihat semua</a>
			</div>
			{#if data.upcomingEvents.length === 0}
				<p class="text-sm text-slate-500 py-4">Belum ada agenda kegiatan mendatang.</p>
			{:else}
				<ul class="divide-y divide-slate-100 text-sm">
					{#each data.upcomingEvents as ev}
						<li class="py-2.5">
							<div class="font-medium text-slate-900">{ev.title}</div>
							<div class="text-xs text-slate-500">
								{formatMasehiIndonesia(ev.eventDate)}
								{ev.startTime ? ` • ${ev.startTime}` : ''}
								{ev.location ? ` • ${ev.location}` : ''}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<!-- Aktivitas Terbaru -->
		<section class="bg-white rounded-xl border border-slate-200 p-5">
			<div class="flex items-center justify-between mb-3">
				<h2 class="text-base font-semibold text-slate-900">Aktivitas Terbaru</h2>
				<a href="/log-aktivitas" class="text-xs text-blue-900 hover:underline">Log lengkap</a>
			</div>
			{#if data.recentLogs.length === 0}
				<p class="text-sm text-slate-500 py-4">Belum ada catatan aktivitas.</p>
			{:else}
				<ul class="divide-y divide-slate-100 text-sm">
					{#each data.recentLogs as log}
						<li class="py-2">
							<div class="text-slate-800">{log.summary}</div>
							<div class="text-xs text-slate-400">
								{new Date(log.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} • {log.action}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</div>
