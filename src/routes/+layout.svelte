<script lang="ts">
	import '@fontsource/inter/400.css';
	import '@fontsource/inter/500.css';
	import '@fontsource/inter/600.css';
	import '@fontsource/inter/700.css';
	import '../app.css';
	import { page } from '$app/state';
	import type { LayoutData } from './$types.js';
	import type { Snippet } from 'svelte';
	import {
		LayoutDashboard,
		Inbox,
		Send,
		CalendarDays,
		FolderArchive,
		FileBarChart2,
		FileSpreadsheet,
		History,
		DatabaseBackup,
		Settings,
		LogOut,
		Menu,
		X
	} from '@lucide/svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	let mobileMenuOpen = $state(false);

	const navItems = [
		{ href: '/', label: 'Dashboard', icon: LayoutDashboard },
		{ href: '/surat-masuk', label: 'Surat Masuk', icon: Inbox },
		{ href: '/surat-keluar', label: 'Surat Keluar', icon: Send },
		{ href: '/agenda', label: 'Agenda Surat', icon: CalendarDays },
		{ href: '/arsip', label: 'Arsip Digital', icon: FolderArchive },
		{ href: '/laporan', label: 'Laporan & Rekap', icon: FileBarChart2 },
		{ href: '/impor-data', label: 'Impor Data', icon: FileSpreadsheet },
		{ href: '/log-aktivitas', label: 'Log Aktivitas', icon: History },
		{ href: '/backup', label: 'Backup & Restore', icon: DatabaseBackup },
		{ href: '/pengaturan', label: 'Pengaturan', icon: Settings }
	];

	function isActive(href: string, pathname: string): boolean {
		if (href === '/') return pathname === '/';
		return pathname === href || pathname.startsWith(href + '/');
	}

	const showShell = $derived(
		Boolean(data.user) &&
			page.url.pathname !== '/login' &&
			page.url.pathname !== '/ganti-password'
	);
</script>

<svelte:head>
	{#if data.appLogoUrl}
		<link rel="icon" href={data.appLogoUrl} />
	{/if}
</svelte:head>

{#if showShell}
	<div class="min-h-screen flex bg-slate-50 text-slate-900">
		<!-- Sidebar Desktop -->
		<aside class="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
			<div class="px-5 py-4 border-b border-slate-200 flex items-center justify-start">
				{#if data.appLogoUrl}
					<img src={data.appLogoUrl} alt={data.orgName} class="h-12 w-auto object-contain" />
				{:else}
					<span class="text-sm font-bold text-slate-900">{data.orgName}</span>
				{/if}
			</div>

			<nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
				{#each navItems as item}
					{@const active = isActive(item.href, page.url.pathname)}
					{@const Icon = item.icon}
					<a
						href={item.href}
						class="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition {active
							? 'bg-blue-900 text-white'
							: 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'}"
					>
						<Icon class="w-4 h-4 shrink-0 {active ? 'text-white' : 'text-slate-500'}" />
						<span class="truncate">{item.label}</span>
					</a>
				{/each}
			</nav>

			<div class="p-4 border-t border-slate-200">
				<div class="flex items-center justify-between gap-2">
					<div class="min-w-0">
						<p class="text-xs text-slate-500">Masuk sebagai</p>
						<p class="text-sm font-medium text-slate-800 truncate">{data.user?.username}</p>
					</div>
					<form method="POST" action="/logout">
						<button
							type="submit"
							class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							<LogOut class="w-3.5 h-3.5" />
							<span>Keluar</span>
						</button>
					</form>
				</div>
			</div>
		</aside>

		<!-- Mobile Header -->
		<div class="flex-1 lg:pl-64 flex flex-col min-w-0">
			<header class="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
				<div class="flex items-center">
					{#if data.appLogoUrl}
						<img src={data.appLogoUrl} alt={data.orgName} class="h-8 w-auto object-contain" />
					{:else}
						<span class="text-sm font-bold text-slate-900">{data.orgName}</span>
					{/if}
				</div>
				<button
					type="button"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
				>
					{#if mobileMenuOpen}
						<X class="w-4 h-4" />
						<span>Tutup</span>
					{:else}
						<Menu class="w-4 h-4" />
						<span>Menu</span>
					{/if}
				</button>
			</header>

			{#if mobileMenuOpen}
				<div class="lg:hidden bg-white border-b border-slate-200 px-3 py-3 space-y-1">
					{#each navItems as item}
						{@const active = isActive(item.href, page.url.pathname)}
						{@const Icon = item.icon}
						<a
							href={item.href}
							onclick={() => (mobileMenuOpen = false)}
							class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium {active
								? 'bg-blue-900 text-white'
								: 'text-slate-700 hover:bg-slate-100'}"
						>
							<Icon class="w-4 h-4 shrink-0 {active ? 'text-white' : 'text-slate-500'}" />
							<span>{item.label}</span>
						</a>
					{/each}
					<form method="POST" action="/logout" class="pt-2 border-t border-slate-100">
						<button type="submit" class="w-full flex items-center gap-3 text-left rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
							<LogOut class="w-4 h-4 shrink-0" />
							<span>Keluar ({data.user?.username})</span>
						</button>
					</form>
				</div>
			{/if}

			<main class="flex-1 p-4 sm:p-6 lg:p-8 w-full">
				{@render children()}
			</main>
		</div>
	</div>
{:else}
	{@render children()}
{/if}
