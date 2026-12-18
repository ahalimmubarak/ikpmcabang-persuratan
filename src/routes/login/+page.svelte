<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types.js';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let loading = $state(false);
</script>

<div class="min-h-screen flex items-center justify-center bg-slate-100 px-4">
	<div class="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8">
		<div class="mb-6 text-center">
			{#if data.appLogoUrl}
				<img src={data.appLogoUrl} alt={data.orgName} class="mx-auto h-16 w-auto object-contain mb-3" />
			{/if}
			<h1 class="text-xl font-semibold text-slate-900">Sistem Persuratan Organisasi</h1>
			<p class="text-sm text-slate-500 mt-1">Masuk untuk mengelola surat masuk, surat keluar, dan arsip.</p>
		</div>

		{#if form?.error}
			<div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
				{form.error}
			</div>
		{/if}

		<form
			method="POST"
			use:enhance={() => {
				loading = true;
				return async ({ result, update }) => {
					try {
						if (result.type === 'redirect') {
							window.location.assign(result.location);
							return;
						}
						await update();
					} finally {
						loading = false;
					}
				};
			}}
			class="space-y-4"
		>
			<div>
				<label for="username" class="block text-sm font-medium text-slate-700 mb-1">Username</label>
				<input
					id="username"
					name="username"
					type="text"
					required
					autocomplete="username"
					class="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
					placeholder="Masukkan username"
				/>
			</div>

			<div>
				<label for="password" class="block text-sm font-medium text-slate-700 mb-1">Password</label>
				<input
					id="password"
					name="password"
					type="password"
					required
					autocomplete="current-password"
					class="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/20"
					placeholder="Masukkan password"
				/>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition cursor-pointer"
			>
				{loading ? 'Memproses...' : 'Masuk'}
			</button>
		</form>
	</div>
</div>
