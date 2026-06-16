const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
    maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
    closeWindow: () => ipcRenderer.invoke('close-window'),
    
    readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
    writeFile: (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
    selectDirectory: () => ipcRenderer.invoke('select-directory'),
    listDirectory: (dirPath) => ipcRenderer.invoke('list-directory', dirPath),
    loadSkills: () => ipcRenderer.invoke('load-skills'),
    searchFiles: (dirPath, query) => ipcRenderer.invoke('search-files', dirPath, query),
    executeCode: (code, language) => ipcRenderer.invoke('execute-code', code, language),
    gitStatus: (dirPath) => ipcRenderer.invoke('git-status', dirPath),
    gitCommit: (dirPath, message) => ipcRenderer.invoke('git-commit', dirPath, message),
    gitDiff: (dirPath, file) => ipcRenderer.invoke('git-diff', dirPath, file),
    
    onNewChat: (callback) => ipcRenderer.on('new-chat', callback),
    onFileOpened: (callback) => ipcRenderer.on('file-opened', (event, data) => callback(data)),
    onSaveFile: (callback) => ipcRenderer.on('save-file', callback)
});