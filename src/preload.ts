// This is the Electron preload script for secure IPC communication.

const { contextBridge, ipcRenderer } = require('electron');

// Secure IPC communication
contextBridge.exposeInMainWorld('api', {
    send: (channel, data) => {
        // whitelist channels
        let validChannels = ['toMain'];
        if (validChannels.includes(channel)) {
            ipcRenderer.send(channel, data);
        }
    },
    receive: (channel, func) => {
        let validChannels = ['fromMain'];
        if (validChannels.includes(channel)) {
            // Strip event as it includes 'event' as the first argument
            ipcRenderer.on(channel, (event, ...args) => func(...args));
        }
    }
});
