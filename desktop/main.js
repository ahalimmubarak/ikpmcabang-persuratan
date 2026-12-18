const { app, BrowserWindow, Menu, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const DEFAULT_SERVER_URL = process.env.IKPM_SERVER_URL || 'http://localhost:3000';

let mainWindow = null;
let settingsWindow = null;
let lastLoadError = '';

function getConfigPath() {
	return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
	try {
		const raw = fs.readFileSync(getConfigPath(), 'utf-8');
		const parsed = JSON.parse(raw);
		if (parsed && typeof parsed.serverUrl === 'string' && parsed.serverUrl.trim()) {
			return { serverUrl: normalizeUrl(parsed.serverUrl) };
		}
	} catch {
		// Gunakan default jika config belum ada
	}
	return { serverUrl: normalizeUrl(DEFAULT_SERVER_URL) };
}

function saveConfig(config) {
	fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
	fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf-8');
}

function normalizeUrl(url) {
	let trimmed = String(url || '').trim();
	if (!trimmed) return DEFAULT_SERVER_URL;
	if (!/^https?:\/\//i.test(trimmed)) {
		trimmed = 'http://' + trimmed;
	}
	return trimmed.replace(/\/+$/, '');
}

function loadServerUrl() {
	if (!mainWindow || mainWindow.isDestroyed()) return;
	const { serverUrl } = loadConfig();
	lastLoadError = '';
	mainWindow.loadURL(serverUrl).catch(() => {
		// Ditangani oleh event did-fail-load
	});
}

function openSettingsWindow() {
	if (settingsWindow && !settingsWindow.isDestroyed()) {
		settingsWindow.focus();
		return;
	}

	settingsWindow = new BrowserWindow({
		width: 480,
		height: 360,
		resizable: false,
		minimizable: false,
		maximizable: false,
		parent: mainWindow || undefined,
		modal: Boolean(mainWindow),
		title: 'Pengaturan URL Server',
		icon: path.join(__dirname, 'assets', 'icon.png'),
		autoHideMenuBar: true,
		webPreferences: {
			preload: path.join(__dirname, 'preload.js'),
			contextIsolation: true,
			nodeIntegration: false
		}
	});

	settingsWindow.loadFile(path.join(__dirname, 'settings.html'));
}

function buildMenu() {
	const template = [
		{
			label: 'Aplikasi',
			submenu: [
				{
					label: 'Beranda',
					accelerator: 'Ctrl+H',
					click: () => loadServerUrl()
				},
				{
					label: 'Muat Ulang',
					accelerator: 'F5',
					click: () => {
						if (mainWindow && !mainWindow.isDestroyed()) {
							const current = mainWindow.webContents.getURL();
							if (current.startsWith('file://')) {
								loadServerUrl();
							} else {
								mainWindow.webContents.reload();
							}
						}
					}
				},
				{ type: 'separator' },
				{
					label: 'Pengaturan URL Server...',
					accelerator: 'Ctrl+,',
					click: () => openSettingsWindow()
				},
				{ type: 'separator' },
				{
					label: 'Keluar',
					accelerator: 'Alt+F4',
					click: () => app.quit()
				}
			]
		},
		{
			label: 'Navigasi',
			submenu: [
				{
					label: 'Kembali',
					accelerator: 'Alt+Left',
					click: () => {
						if (mainWindow?.webContents.canGoBack()) {
							mainWindow.webContents.goBack();
						}
					}
				},
				{
					label: 'Maju',
					accelerator: 'Alt+Right',
					click: () => {
						if (mainWindow?.webContents.canGoForward()) {
							mainWindow.webContents.goForward();
						}
					}
				}
			]
		},
		{
			label: 'Tampilan',
			submenu: [
				{ label: 'Perbesar', role: 'zoomIn' },
				{ label: 'Perkecil', role: 'zoomOut' },
				{ label: 'Ukuran Normal', role: 'resetZoom' },
				{ type: 'separator' },
				{ label: 'Layar Penuh', role: 'togglefullscreen' }
			]
		}
	];

	Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
	mainWindow = new BrowserWindow({
		width: 1280,
		height: 820,
		minWidth: 960,
		minHeight: 640,
		title: 'IKPM Jambi Surat',
		icon: path.join(__dirname, 'assets', 'icon.png'),
		webPreferences: {
			preload: path.join(__dirname, 'preload.js'),
			contextIsolation: true,
			nodeIntegration: false
		}
	});

	buildMenu();

	mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
		if (!isMainFrame || errorCode === -3) return; // Abaikan ERR_ABORTED atau subframe
		lastLoadError = `${errorDescription} (kode ${errorCode}) - ${validatedURL}`;
		mainWindow.loadFile(path.join(__dirname, 'offline.html'));
	});

	// Buka link eksternal di browser default, sedangkan link internal (seperti ekspor PDF) tetap di app
	mainWindow.webContents.setWindowOpenHandler(({ url }) => {
		const { serverUrl } = loadConfig();
		try {
			const targetOrigin = new URL(url).origin;
			const serverOrigin = new URL(serverUrl).origin;
			if (targetOrigin === serverOrigin) {
				// Untuk ekspor PDF / preview tab baru dari server yang sama
				return {
					action: 'allow',
					overrideBrowserWindowOptions: {
						width: 1024,
						height: 768,
						icon: path.join(__dirname, 'assets', 'icon.png'),
						autoHideMenuBar: true
					}
				};
			}
		} catch {
			// Abaikan URL tidak valid
		}
		shell.openExternal(url);
		return { action: 'deny' };
	});

	// Tangani unduhan file (PDF, Word, Excel, JPG, Backup ZIP)
	mainWindow.webContents.session.on('will-download', (_event, item) => {
		const fileName = item.getFilename() || 'unduhan';
		const savePath = dialog.showSaveDialogSync(mainWindow, {
			title: 'Simpan Berkas',
			defaultPath: path.join(app.getPath('downloads'), fileName)
		});
		if (savePath) {
			item.setSavePath(savePath);
		} else {
			item.cancel();
		}
	});

	loadServerUrl();
}

ipcMain.handle('desktop:get-status', () => {
	const { serverUrl } = loadConfig();
	return {
		serverUrl,
		defaultUrl: DEFAULT_SERVER_URL,
		lastError: lastLoadError
	};
});

ipcMain.handle('desktop:retry', () => {
	loadServerUrl();
	return true;
});

ipcMain.handle('desktop:open-settings', () => {
	openSettingsWindow();
	return true;
});

ipcMain.handle('desktop:save-url', (_event, newUrl) => {
	const normalized = normalizeUrl(newUrl);
	saveConfig({ serverUrl: normalized });
	if (settingsWindow && !settingsWindow.isDestroyed()) {
		settingsWindow.close();
	}
	loadServerUrl();
	return normalized;
});

app.whenReady().then(() => {
	createMainWindow();
	app.on('activate', () => {
		if (BrowserWindow.getAllWindows().length === 0) {
			createMainWindow();
		}
	});
});

app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') {
		app.quit();
	}
});
