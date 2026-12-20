const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('krok', {
  run: (...args) => ipcRenderer.invoke('run', ...args),
  lab: (...args) => ipcRenderer.invoke('lab', ...args),
  step: (f) => ipcRenderer.on('step', (_e, label) => f(label)),
  example: () => ipcRenderer.invoke('example'),
  mac: process.platform === 'darwin',
})
