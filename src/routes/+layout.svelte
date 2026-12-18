<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import type { LayoutData } from './$types.js';
	import type { Snippet } from 'svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	let mobileMenuOpen = $state(false);

	const navItems = [
		{ href: '/', label: 'Dashboard' },
		{ href: '/surat-masuk', label: 'Surat Masuk' },
		{ href: '/surat-keluar', label: 'Surat Keluar' },
		{ href: '/agenda', label: 'Agenda Surat' },
		{ href: '/arsip', label: 'Arsip Digital' },
		{ href: '/laporan', label: 'Laporan & Rekap' },
		{ href: '/impor-data', label: 'Impor Data' },
		{ href: '/log-aktivitas', label: 'Log Aktivitas' },
		{ href: '/backup', label: 'Backup & Restore' },
		{ href: '/pengaturan', label: 'Pengaturan' }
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

{#if showShell}
	<div class="min-h-screen flex bg-slate-50 text-slate-900">
		<!-- Sidebar Desktop -->
		<aside class="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
			<div class="px-5 py-5 border-b border-slate-200">
				<div class="flex items-center gap-3">
					<div class="h-9 w-9 rounded-lg bg-blue-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
						SP
					</div>
					<div class="min-w-0">
						<p class="text-sm font-semibold text-slate-900 truncate">{data.orgName}</p>
						<p class="text-xs text-slate-500 truncate">{data.subOrgName || 'Sekretariat Cabang'}</p>
					</div>
				</div>
			</div>

			<nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
				{#each navItems as item}
					{@const active = isActive(item.href, page.url.pathname)}
					<a
						href={item.href}
						class="block rounded-lg px-3.5 py-2.5 text-sm font-medium transition {active
							? 'bg-blue-900 text-white'
							: 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'}"
					>
						{item.label}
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
							class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							Keluar
						</button>
					</form>
				</div>
			</div>
		</aside>

		<!-- Mobile Header -->
		<div class="flex-1 lg:pl-64 flex flex-col min-w-0">
			<header class="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
				<div class="flex items-center gap-2.5">
					<div class="h-8 w-8 rounded-md bg-blue-900 text-white flex items-center justify-center font-bold text-xs">
						SP
					</div>
					<span class="font-semibold text-sm text-slate-900">{data.orgName}</span>
				</div>
				<button
					type="button"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
				>
					{mobileMenuOpen ? 'Tutup' : 'Menu'}
				</button>
			</header>

			{#if mobileMenuOpen}
				<div class="lg:hidden bg-white border-b border-slate-200 px-3 py-3 space-y-1">
					{#each navItems as item}
						{@const active = isActive(item.href, page.url.pathname)}
						<a
							href={item.href}
							onclick={() => (mobileMenuOpen = false)}
							class="block rounded-lg px-3 py-2 text-sm font-medium {active
								? 'bg-blue-900 text-white'
								: 'text-slate-700 hover:bg-slate-100'}"
						>
							{item.label}
						</a>
					{/each}
					<form method="POST" action="/logout" class="pt-2 border-t border-slate-100">
						<button type="submit" class="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
							Keluar ({data.user?.username})
						</button>
					</form>
				</div>
			{/if}

			<main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
				{@render children()}
			</main>
		</div>
	</div>
{:else}
	{@render children()}
{/if}
