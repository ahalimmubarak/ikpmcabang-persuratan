<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types.js';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let loading = $state(false);
</script>

<div class="min-h-screen flex items-center justify-center bg-slate-100 px-4">
	<div class="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8">
		<h1 class="text-xl font-semibold text-slate-900">Ganti Password</h1>
		{#if data.mustChangePassword}
			<p class="mt-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
				Demi keamanan, Anda wajib mengganti password bawaan saat login pertama sebelum melanjutkan.
			</p>
		{:else}
			<p class="mt-1 text-sm text-slate-500">Perbarui password akun sekretaris Anda.</p>
		{/if}

		{#if form?.error}
			<div class="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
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
			class="mt-5 space-y-4"
		>
			<div>
				<label for="currentPassword" class="block text-sm font-medium text-slate-700 mb-1">Password Saat Ini</label>
				<input
					id="currentPassword"
					name="currentPassword"
					type="password"
					required
					class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-800 focus:outline-none"
				/>
			</div>
			<div>
				<label for="newPassword" class="block text-sm font-medium text-slate-700 mb-1">Password Baru (min. 8 karakter)</label>
				<input
					id="newPassword"
					name="newPassword"
					type="password"
					required
					minlength="8"
					class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-800 focus:outline-none"
				/>
			</div>
			<div>
				<label for="confirmPassword" class="block text-sm font-medium text-slate-700 mb-1">Konfirmasi Password Baru</label>
				<input
					id="confirmPassword"
					name="confirmPassword"
					type="password"
					required
					minlength="8"
					class="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-800 focus:outline-none"
				/>
			</div>
			<button
				type="submit"
				disabled={loading}
				class="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
			>
				{loading ? 'Menyimpan...' : 'Simpan Password Baru'}
			</button>
		</form>
	</div>
</div>
