/**
 * preload.js
 * Runs in the renderer context but has access to Node/Electron APIs.
 * Exposes a safe, limited API to the renderer via contextBridge.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Save resume as PDF (opens native save dialog)
  savePDF: () => ipcRenderer.invoke('print-to-pdf'),

  // Open native OS print dialog
  printNative: () => ipcRenderer.invoke('print-native'),

  // Listen for menu-triggered events
  onTriggerPDF: (callback) => ipcRenderer.on('trigger-pdf', callback),
  onTriggerPrint: (callback) => ipcRenderer.on('trigger-print', callback),
});
