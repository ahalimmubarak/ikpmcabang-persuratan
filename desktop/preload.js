const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ikpmDesktop', {
	getStatus: () => ipcRenderer.invoke('desktop:get-status'),
	retry: () => ipcRenderer.invoke('desktop:retry'),
	openSettings: () => ipcRenderer.invoke('desktop:open-settings'),
	saveUrl: (url) => ipcRenderer.invoke('desktop:save-url', url)
});
