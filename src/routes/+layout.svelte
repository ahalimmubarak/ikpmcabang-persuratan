<script lang="ts">
	import '@fontsource/inter/400.css';
	import '@fontsource/inter/500.css';
	import '@fontsource/inter/600.css';
	import '@fontsource/inter/700.css';
	import '../app.css';
	import { page } from '$app/state';
	import type { LayoutData } from './$types.js';
	import { onMount } from 'svelte';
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
		X,
		PanelLeftClose,
		PanelLeftOpen,
		Sun,
		Moon
	} from '@lucide/svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	let mobileMenuOpen = $state(false);
	let sidebarCollapsed = $state(false);
	let isDark = $state(false);

	onMount(() => {
		isDark = document.documentElement.classList.contains('dark');
		try {
			sidebarCollapsed = localStorage.getItem('ikpm_sidebar_collapsed') === '1';
		} catch {
			// Abaikan jika localStorage tidak tersedia
		}
	});

	function toggleTheme() {
		isDark = !isDark;
		document.documentElement.classList.toggle('dark', isDark);
		try {
			localStorage.setItem('ikpm_theme', isDark ? 'dark' : 'light');
		} catch {
			// Abaikan jika localStorage tidak tersedia
		}
	}

	function toggleSidebar() {
		sidebarCollapsed = !sidebarCollapsed;
		try {
			localStorage.setItem('ikpm_sidebar_collapsed', sidebarCollapsed ? '1' : '0');
		} catch {
			// Abaikan jika localStorage tidak tersedia
		}
	}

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
			page.url.pathname !== '/ganti-password' &&
			!page.url.pathname.startsWith('/verifikasi')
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
		<aside
			class="hidden lg:flex {sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'} lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 transition-all duration-200"
		>
			<div
				class="border-b border-slate-200 flex items-center {sidebarCollapsed
					? 'flex-col justify-center gap-2 px-2 py-3'
					: 'justify-between gap-2 px-5 py-4'}"
			>
				{#if data.appLogoUrl}
					<img
						src={data.appLogoUrl}
						alt={data.orgName}
						class="{sidebarCollapsed ? 'h-8' : 'h-12'} w-auto object-contain"
					/>
				{:else if !sidebarCollapsed}
					<span class="text-sm font-bold text-slate-900 truncate">{data.orgName}</span>
				{/if}
				<button
					type="button"
					onclick={toggleSidebar}
					title={sidebarCollapsed ? 'Perluas panel kiri' : 'Ciutkan panel kiri'}
					aria-label={sidebarCollapsed ? 'Perluas panel kiri' : 'Ciutkan panel kiri'}
					class="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer shrink-0"
				>
					{#if sidebarCollapsed}
						<PanelLeftOpen class="w-4 h-4" />
					{:else}
						<PanelLeftClose class="w-4 h-4" />
					{/if}
				</button>
			</div>

			<nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
				{#each navItems as item}
					{@const active = isActive(item.href, page.url.pathname)}
					{@const Icon = item.icon}
					<a
						href={item.href}
						title={sidebarCollapsed ? item.label : undefined}
						class="flex items-center {sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'} rounded-lg py-2.5 text-sm font-medium transition {active
							? 'bg-blue-900 text-white'
							: 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'}"
					>
						<Icon class="w-4 h-4 shrink-0 {active ? 'text-white' : 'text-slate-500'}" />
						{#if !sidebarCollapsed}
							<span class="truncate">{item.label}</span>
						{/if}
					</a>
				{/each}
			</nav>

			<div class="p-4 border-t border-slate-200">
				<div class="flex {sidebarCollapsed ? 'flex-col items-center gap-2' : 'items-center justify-between gap-2'}">
					{#if !sidebarCollapsed}
						<p class="text-sm font-medium text-slate-800 truncate min-w-0">{data.user?.username}</p>
					{/if}
					<div class="flex {sidebarCollapsed ? 'flex-col items-center gap-2' : 'items-center gap-1.5'}">
						<button
							type="button"
							onclick={toggleTheme}
							title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
							aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
							class="inline-flex items-center justify-center rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
						>
							{#if isDark}
								<Sun class="w-3.5 h-3.5" />
							{:else}
								<Moon class="w-3.5 h-3.5" />
							{/if}
						</button>
						<form method="POST" action="/logout">
							<button
								type="submit"
								title={sidebarCollapsed ? `Keluar (${data.user?.username ?? ''})` : 'Keluar'}
								aria-label="Keluar"
								class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 {sidebarCollapsed ? 'p-2' : 'px-3 py-1.5'} text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
							>
								<LogOut class="w-3.5 h-3.5" />
								{#if !sidebarCollapsed}
									<span>Keluar</span>
								{/if}
							</button>
						</form>
					</div>
				</div>
			</div>
		</aside>

		<!-- Mobile Header -->
		<div class="flex-1 {sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'} flex flex-col min-w-0 transition-all duration-200">
			<header class="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
				<div class="flex items-center">
					{#if data.appLogoUrl}
						<img src={data.appLogoUrl} alt={data.orgName} class="h-8 w-auto object-contain" />
					{:else}
						<span class="text-sm font-bold text-slate-900">{data.orgName}</span>
					{/if}
				</div>
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={toggleTheme}
						title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
						aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
						class="inline-flex items-center justify-center rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
					>
						{#if isDark}
							<Sun class="w-4 h-4" />
						{:else}
							<Moon class="w-4 h-4" />
						{/if}
					</button>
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
				</div>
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
	<button
		type="button"
		onclick={toggleTheme}
		title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
		aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
		class="fixed top-4 right-4 z-40 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-100 transition cursor-pointer"
	>
		{#if isDark}
			<Sun class="w-4 h-4" />
		{:else}
			<Moon class="w-4 h-4" />
		{/if}
	</button>
	{@render children()}
{/if}
