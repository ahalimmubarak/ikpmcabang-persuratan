<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types.js';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const tabs = [
		{ id: 'org', label: 'Organisasi & Kop' },
		{ id: 'sections', label: 'Kode Bagian' },
		{ id: 'types', label: 'Jenis Surat' },
		{ id: 'signers', label: 'Penandatangan & TTD' },
		{ id: 'password', label: 'Keamanan Akun' }
	] as const;

	type TabId = (typeof tabs)[number]['id'];
	let activeTab = $state<TabId>('org');

	$effect(() => {
		const sec = form?.section;
		if (sec === 'org' || sec === 'sections' || sec === 'types' || sec === 'signers' || sec === 'password') {
			activeTab = sec;
		}
	});
</script>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Pengaturan Sistem</h1>
		<p class="text-sm text-slate-500 mt-1">
			Kelola profil organisasi, format penomoran surat, kode bagian, jenis surat, penandatangan, dan keamanan akun.
		</p>
	</div>

	<div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
		{#each tabs as tab}
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === tab.id}
				onclick={() => (activeTab = tab.id)}
				class="rounded-lg px-3.5 py-2 text-xs font-medium transition cursor-pointer {activeTab === tab.id
					? 'bg-blue-900 text-white'
					: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}"
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<!-- 1. Profil Organisasi & Format Penomoran -->
	<section class="bg-white rounded-xl border border-slate-200 p-6 {activeTab === 'org' ? '' : 'hidden'}">
		<h2 class="text-lg font-semibold text-slate-900">Profil Organisasi & Format Penomoran</h2>
		<p class="text-xs text-slate-500 mt-0.5">Digunakan pada Kop Surat dan pola nomor otomatis.</p>

		{#if form?.section === 'org' && form?.error}
			<div class="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{form.error}</div>
		{/if}
		{#if form?.section === 'org' && form?.success}
			<div class="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{form.success}</div>
		{/if}

		<form method="POST" action="?/saveOrg" enctype="multipart/form-data" use:enhance class="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
			<div>
				<label for="institutionName" class="block text-sm font-medium text-slate-700 mb-1">Nama Lembaga <span class="text-xs font-normal text-slate-500">(gunakan &lt;br&gt; atau Enter untuk baris baru)</span></label>
				<textarea id="institutionName" name="institutionName" rows="2" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">{data.org?.institutionName ?? ''}</textarea>
			</div>
			<div>
				<label for="subInstitutionName" class="block text-sm font-medium text-slate-700 mb-1">Sub-Lembaga (Cabang) <span class="text-xs font-normal text-slate-500">(gunakan &lt;br&gt; atau Enter untuk baris baru)</span></label>
				<textarea id="subInstitutionName" name="subInstitutionName" rows="2" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">{data.org?.subInstitutionName ?? ''}</textarea>
			</div>
			<div>
				<label for="institutionCode" class="block text-sm font-medium text-slate-700 mb-1">Kode Lembaga (untuk Nomor Surat)</label>
				<input id="institutionCode" name="institutionCode" type="text" required value={data.org?.institutionCode ?? ''} placeholder="Contoh: IKPM-Jambi" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="phone" class="block text-sm font-medium text-slate-700 mb-1">Kontak/Telepon</label>
				<input id="phone" name="phone" type="text" value={data.org?.phone ?? ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div class="md:col-span-2">
				<label for="address" class="block text-sm font-medium text-slate-700 mb-1">Alamat Sekretariat <span class="text-xs font-normal text-slate-500">(gunakan &lt;br&gt; atau Enter untuk baris baru)</span></label>
				<textarea id="address" name="address" rows="2" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">{data.org?.address ?? ''}</textarea>
			</div>
			<div>
				<label for="email" class="block text-sm font-medium text-slate-700 mb-1">Email</label>
				<input id="email" name="email" type="email" value={data.org?.email ?? ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="website" class="block text-sm font-medium text-slate-700 mb-1">Website</label>
				<input id="website" name="website" type="text" value={data.org?.website ?? ''} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>

			<div>
				<label for="kopVariant" class="block text-sm font-medium text-slate-700 mb-1">Varian Kop Surat</label>
				<select id="kopVariant" name="kopVariant" value={data.org?.kopVariant ?? 'color'} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
					<option value="color">Berwarna</option>
					<option value="bw">Hitam-Putih (Cetak Monokrom)</option>
				</select>
			</div>
			<div>
				<label for="numberingMode" class="block text-sm font-medium text-slate-700 mb-1">Mode Nomor Urut Tahunan</label>
				<select id="numberingMode" name="numberingMode" value={data.org?.numberingMode ?? 'combined'} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
					<option value="combined">Gabungan semua jenis surat (Default)</option>
					<option value="per_type">Terpisah per jenis surat</option>
				</select>
			</div>
			<div>
				<label for="hijriOffset" class="block text-sm font-medium text-slate-700 mb-1">Koreksi Default Tanggal Hijriyah</label>
				<select id="hijriOffset" name="hijriOffset" value={String(data.org?.hijriOffset ?? 0)} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
					<option value="-1">-1 Hari</option>
					<option value="0">0 Hari (Standar)</option>
					<option value="1">+1 Hari</option>
				</select>
			</div>
			<div>
				<label for="bodyFontSizePt" class="block text-sm font-medium text-slate-700 mb-1">Ukuran Font Isi Surat</label>
				<select id="bodyFontSizePt" name="bodyFontSizePt" value={data.org?.bodyFontSizePt ?? '12'} class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
					<option value="11">11 pt</option>
					<option value="11.5">11.5 pt</option>
					<option value="12">12 pt (Default)</option>
				</select>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-2 pt-2 border-t border-slate-100">
				<div>
					<label for="logoFile" class="block text-sm font-medium text-slate-700 mb-1">Logo Kop Surat (PNG/JPG/WEBP)</label>
					<input id="logoFile" name="logoFile" type="file" accept="image/png,image/jpeg,image/webp" class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-medium hover:file:bg-slate-200" />
					{#if data.org?.logoFileId}
						<img src="/api/files/{data.org.logoFileId}" alt="Logo kop surat" class="mt-2 h-14 object-contain border border-slate-200 rounded p-1" />
						<label class="mt-1.5 inline-flex items-center gap-1.5 text-xs text-red-700 cursor-pointer">
							<input type="checkbox" name="removeLogo" />
							Hapus logo kop saat disimpan
						</label>
					{/if}
				</div>
				<div>
					<label for="appLogoFile" class="block text-sm font-medium text-slate-700 mb-1">Logo Aplikasi &amp; Favicon (PNG/JPG/WEBP)</label>
					<input id="appLogoFile" name="appLogoFile" type="file" accept="image/png,image/jpeg,image/webp" class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-medium hover:file:bg-slate-200" />
					<p class="mt-1 text-[11px] text-slate-500">Opsional. Dipakai untuk sidebar, halaman login, verifikasi, dan favicon tab browser. Jika kosong, memakai Logo Kop Surat.</p>
					{#if data.org?.appLogoFileId}
						<img src="/api/files/{data.org.appLogoFileId}" alt="Logo aplikasi" class="mt-2 h-14 object-contain border border-slate-200 rounded p-1" />
						<label class="mt-1.5 inline-flex items-center gap-1.5 text-xs text-red-700 cursor-pointer">
							<input type="checkbox" name="removeAppLogo" />
							Hapus logo aplikasi saat disimpan
						</label>
					{/if}
				</div>
				<div>
					<label for="stampFile" class="block text-sm font-medium text-slate-700 mb-1">Stempel Organisasi (PNG Transparan)</label>
					<input id="stampFile" name="stampFile" type="file" accept="image/png,image/webp" class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-medium hover:file:bg-slate-200" />
					{#if data.org?.stampFileId}
						<img src="/api/files/{data.org.stampFileId}" alt="Stempel organisasi" class="mt-2 h-14 object-contain border border-slate-200 rounded p-1" />
						<label class="mt-1.5 inline-flex items-center gap-1.5 text-xs text-red-700 cursor-pointer">
							<input type="checkbox" name="removeStamp" />
							Hapus stempel saat disimpan
						</label>
					{/if}
				</div>
			</div>

			<div class="md:col-span-2 flex justify-end">
				<button type="submit" class="rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
					Simpan Profil Organisasi
				</button>
			</div>
		</form>
	</section>

	<!-- 2. Kode Bagian -->
	<section class="bg-white rounded-xl border border-slate-200 p-6 {activeTab === 'sections' ? '' : 'hidden'}">
		<h2 class="text-lg font-semibold text-slate-900">Kode Bagian (Huruf Kapital)</h2>
		<p class="text-xs text-slate-500 mt-0.5">Contoh: A = Pimpinan/Ketua, B = Sekretariat, C = Bendahara.</p>

		{#if form?.section === 'sections' && form?.error}
			<div class="mt-3 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{form.error}</div>
		{/if}
		{#if form?.section === 'sections' && form?.success}
			<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">{form.success}</div>
		{/if}

		<div class="mt-4 overflow-x-auto">
			<table class="w-full text-sm text-left border-collapse">
				<thead>
					<tr class="border-b border-slate-200 text-slate-500 text-xs uppercase">
						<th class="py-2 pr-3">Kode</th>
						<th class="py-2 pr-3">Nama Bagian</th>
						<th class="py-2 pr-3">Aktif</th>
						<th class="py-2">Aksi</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each data.sections as sec}
						<tr>
							<td class="py-2 pr-3" colspan="4">
								<form method="POST" action="?/saveSection" use:enhance class="flex flex-wrap items-center gap-2">
									<input type="hidden" name="id" value={sec.id} />
									<input name="code" type="text" value={sec.code} required class="w-20 rounded border border-slate-300 px-2.5 py-1.5 text-sm uppercase" />
									<input name="name" type="text" value={sec.name} required class="flex-1 min-w-44 rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
									<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 px-2">
										<input type="checkbox" name="isActive" checked={sec.isActive} />
										Aktif
									</label>
									<button type="submit" class="rounded bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer">
										Simpan
									</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<form method="POST" action="?/saveSection" use:enhance class="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
			<input type="hidden" name="isActive" value="true" />
			<input name="code" type="text" placeholder="Kode (mis. D)" required class="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase" />
			<input name="name" type="text" placeholder="Nama bagian baru" required class="flex-1 min-w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
			<button type="submit" class="rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
				+ Tambah Bagian
			</button>
		</form>
	</section>

	<!-- 3. Jenis Surat -->
	<section class="bg-white rounded-xl border border-slate-200 p-6 {activeTab === 'types' ? '' : 'hidden'}">
		<h2 class="text-lg font-semibold text-slate-900">Jenis Surat & Kode (Huruf Kecil)</h2>
		<p class="text-xs text-slate-500 mt-0.5">Kode a-z digunakan dalam format nomor surat: [Urut]/[Lembaga]/[Bagian]-[Jenis]/[Bulan]/[Tahun].</p>

		{#if form?.section === 'types' && form?.error}
			<div class="mt-3 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{form.error}</div>
		{/if}
		{#if form?.section === 'types' && form?.success}
			<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">{form.success}</div>
		{/if}

		<div class="mt-4 space-y-2">
			{#each data.letterTypes as lt}
				<form method="POST" action="?/saveLetterType" use:enhance class="flex flex-wrap items-center gap-2 py-1.5 border-b border-slate-100">
					<input type="hidden" name="id" value={lt.id} />
					<input name="code" type="text" value={lt.code} required class="w-16 rounded border border-slate-300 px-2.5 py-1.5 text-sm lowercase" />
					<input name="name" type="text" value={lt.name} required class="flex-1 min-w-44 rounded border border-slate-300 px-2.5 py-1.5 text-sm" />
					<select name="defaultPaperSize" value={lt.defaultPaperSize} class="rounded border border-slate-300 px-2 py-1.5 text-sm bg-white">
						<option value="A4">A4</option>
						<option value="F4">F4</option>
					</select>
					<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 px-1">
						<input type="checkbox" name="useCombinedNumber" checked={lt.useCombinedNumber} />
						Gabungan
					</label>
					<label class="inline-flex items-center gap-1.5 text-xs text-slate-700 px-1">
						<input type="checkbox" name="isActive" checked={lt.isActive} />
						Aktif
					</label>
					<button type="submit" class="rounded bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer">
						Simpan
					</button>
				</form>
			{/each}
		</div>

		<form method="POST" action="?/saveLetterType" use:enhance class="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
			<input type="hidden" name="isActive" value="true" />
			<input type="hidden" name="useCombinedNumber" value="true" />
			<input name="code" type="text" placeholder="Kode (l..z)" required class="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm lowercase" />
			<input name="name" type="text" placeholder="Nama jenis surat baru" required class="flex-1 min-w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
			<select name="defaultPaperSize" class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white">
				<option value="A4">A4</option>
				<option value="F4">F4</option>
			</select>
			<button type="submit" class="rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
				+ Tambah Jenis
			</button>
		</form>
	</section>

	<!-- 4. Penandatangan & Scan TTD -->
	<section class="bg-white rounded-xl border border-slate-200 p-6 {activeTab === 'signers' ? '' : 'hidden'}">
		<h2 class="text-lg font-semibold text-slate-900">Data Penandatangan & Scan TTD</h2>
		<p class="text-xs text-slate-500 mt-0.5">Unggah gambar tanda tangan (PNG transparan) untuk ditempel otomatis pada blok pengesahan.</p>

		{#if form?.section === 'signers' && form?.error}
			<div class="mt-3 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{form.error}</div>
		{/if}
		{#if form?.section === 'signers' && form?.success}
			<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">{form.success}</div>
		{/if}

		<div class="mt-4 space-y-4">
			{#each data.signers as s}
				<form method="POST" action="?/saveSigner" enctype="multipart/form-data" use:enhance class="p-4 rounded-lg border border-slate-200 bg-slate-50/50 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
					<input type="hidden" name="id" value={s.id} />
					<div>
						<label for="signer-name-{s.id}" class="block text-xs font-medium text-slate-600 mb-1">Nama Lengkap</label>
						<input id="signer-name-{s.id}" name="name" type="text" value={s.name} required class="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white" />
					</div>
					<div>
						<label for="signer-title-{s.id}" class="block text-xs font-medium text-slate-600 mb-1">Gelar (opsional)</label>
						<input id="signer-title-{s.id}" name="title" type="text" value={s.title} placeholder="mis. S.Pd.I, M.Pd" class="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white" />
					</div>
					<div>
						<label for="signer-pos-{s.id}" class="block text-xs font-medium text-slate-600 mb-1">Jabatan di Surat</label>
						<input id="signer-pos-{s.id}" name="positionLabel" type="text" value={s.positionLabel} required class="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm bg-white" />
					</div>
					<div class="flex items-center gap-2">
						<label class="inline-flex items-center gap-1.5 text-xs text-slate-700">
							<input type="checkbox" name="isActive" checked={s.isActive} />
							Aktif
						</label>
						<button type="submit" class="ml-auto rounded bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer">
							Simpan
						</button>
					</div>
					<div class="md:col-span-4 flex flex-wrap items-center gap-4 pt-1">
						<input name="signatureFile" type="file" accept="image/png,image/webp" class="text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-slate-200 file:px-2.5 file:py-1 file:text-xs" />
						{#if s.signatureFileId}
							<img src="/api/files/{s.signatureFileId}" alt="TTD {s.name}" class="h-10 object-contain bg-white border border-slate-200 rounded px-2" />
						{:else}
							<span class="text-xs text-slate-500">Belum ada scan TTD</span>
						{/if}
					</div>
				</form>
			{/each}
		</div>

		<form method="POST" action="?/saveSigner" enctype="multipart/form-data" use:enhance class="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
			<input type="hidden" name="isActive" value="true" />
			<div>
				<label for="new-signer-name" class="block text-xs font-medium text-slate-600 mb-1">Nama Penandatangan Baru</label>
				<input id="new-signer-name" name="name" type="text" required placeholder="Nama" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
			</div>
			<div>
				<label for="new-signer-title" class="block text-xs font-medium text-slate-600 mb-1">Gelar</label>
				<input id="new-signer-title" name="title" type="text" placeholder="Gelar" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
			</div>
			<div>
				<label for="new-signer-pos" class="block text-xs font-medium text-slate-600 mb-1">Jabatan</label>
				<input id="new-signer-pos" name="positionLabel" type="text" required placeholder="mis. Ketua/Sekretaris" class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
			</div>
			<div>
				<button type="submit" class="w-full rounded-lg bg-blue-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800 cursor-pointer">
					+ Tambah Penandatangan
				</button>
			</div>
		</form>
	</section>

	<!-- 5. Ganti Password -->
	<section class="bg-white rounded-xl border border-slate-200 p-6 {activeTab === 'password' ? '' : 'hidden'}">
		<h2 class="text-lg font-semibold text-slate-900">Keamanan Akun (Ganti Password)</h2>

		{#if form?.section === 'password' && form?.error}
			<div class="mt-3 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{form.error}</div>
		{/if}
		{#if form?.section === 'password' && form?.success}
			<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-700">{form.success}</div>
		{/if}

		<form method="POST" action="?/changePassword" use:enhance class="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl">
			<div>
				<label for="cp-cur" class="block text-xs font-medium text-slate-700 mb-1">Password Saat Ini</label>
				<input id="cp-cur" name="currentPassword" type="password" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="cp-new" class="block text-xs font-medium text-slate-700 mb-1">Password Baru</label>
				<input id="cp-new" name="newPassword" type="password" required minlength="8" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div>
				<label for="cp-conf" class="block text-xs font-medium text-slate-700 mb-1">Konfirmasi Password Baru</label>
				<input id="cp-conf" name="confirmPassword" type="password" required minlength="8" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
			</div>
			<div class="md:col-span-3">
				<button type="submit" class="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer">
					Perbarui Password
				</button>
			</div>
		</form>
	</section>
</div>
