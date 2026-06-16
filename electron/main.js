const { app, BrowserWindow, ipcMain, dialog, Menu, Tray, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray;

const isDev = process.argv.includes('--dev');

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        frame: false,
        backgroundColor: '#1e1e1e',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadFile(path.join(__dirname, '..', 'src', 'index.html'));

    if (isDev) {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    createMenu();
}

function createMenu() {
    const template = [
        {
            label: '文件',
            submenu: [
                { label: '新建对话', accelerator: 'CmdOrCtrl+N', click: () => mainWindow.webContents.send('new-chat') },
                { label: '打开文件', accelerator: 'CmdOrCtrl+O', click: () => openFile() },
                { label: '保存', accelerator: 'CmdOrCtrl+S', click: () => mainWindow.webContents.send('save-file') },
                { type: 'separator' },
                { label: '退出', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
            ]
        },
        {
            label: '编辑',
            submenu: [
                { role: 'undo', label: '撤销' },
                { role: 'redo', label: '重做' },
                { type: 'separator' },
                { role: 'cut', label: '剪切' },
                { role: 'copy', label: '复制' },
                { role: 'paste', label: '粘贴' },
                { role: 'selectAll', label: '全选' }
            ]
        },
        {
            label: '视图',
            submenu: [
                { role: 'reload', label: '刷新' },
                { role: 'toggleDevTools', label: '开发者工具' },
                { type: 'separator' },
                { role: 'resetZoom', label: '重置缩放' },
                { role: 'zoomIn', label: '放大' },
                { role: 'zoomOut', label: '缩小' },
                { type: 'separator' },
                { role: 'togglefullscreen', label: '全屏' }
            ]
        },
        {
            label: '帮助',
            submenu: [
                { label: '关于', click: () => showAbout() }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

async function openFile() {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [
            { name: 'All Files', extensions: ['*'] },
            { name: 'Python', extensions: ['py'] },
            { name: 'JavaScript', extensions: ['js', 'jsx'] },
            { name: 'TypeScript', extensions: ['ts', 'tsx'] },
            { name: 'Text', extensions: ['txt', 'md'] }
        ]
    });

    if (!result.canceled && result.filePaths.length > 0) {
        const filePath = result.filePaths[0];
        const content = fs.readFileSync(filePath, 'utf-8');
        mainWindow.webContents.send('file-opened', { path: filePath, content });
    }
}

function showAbout() {
    dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: '关于 Code Assistant',
        message: 'Code Assistant Desktop',
        detail: 'AI-Powered Coding Assistant\nVersion 1.0.0\n\n© 2024 MiMo Team'
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

ipcMain.handle('minimize-window', () => mainWindow.minimize());
ipcMain.handle('maximize-window', () => {
    if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow.maximize();
    }
});
ipcMain.handle('close-window', () => mainWindow.close());

ipcMain.handle('read-file', async (event, filePath) => {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        return { success: true, content };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('write-file', async (event, filePath, content) => {
    try {
        fs.writeFileSync(filePath, content, 'utf-8');
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory']
    });
    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

ipcMain.handle('list-directory', async (event, dirPath) => {
    try {
        const items = fs.readdirSync(dirPath, { withFileTypes: true });
        return items.map(item => ({
            name: item.name,
            isDirectory: item.isDirectory(),
            path: path.join(dirPath, item.name)
        }));
    } catch (error) {
        return [];
    }
});

ipcMain.handle('load-skills', async () => {
    try {
        const skillsDir = path.join(__dirname, '..', 'skills');
        if (!fs.existsSync(skillsDir)) return [];
        const files = fs.readdirSync(skillsDir).filter(f => f.endsWith('.json'));
        return files.map(f => {
            try {
                return JSON.parse(fs.readFileSync(path.join(skillsDir, f), 'utf-8'));
            } catch { return null; }
        }).filter(Boolean);
    } catch { return []; }
});

ipcMain.handle('execute-code', async (event, code, language) => {
    const { execSync } = require('child_process');
    const os = require('os');
    const tmpDir = os.tmpdir();
    
    const extMap = {
        javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts',
        python: 'py', py: 'py', bash: 'sh', sh: 'sh',
        powershell: 'ps1', ps1: 'ps1', batch: 'bat', bat: 'bat',
        ruby: 'rb', go: 'go', rust: 'rs', java: 'java'
    };
    
    const ext = extMap[language?.toLowerCase()] || 'txt';
    const cmdMap = {
        js: (f) => `node "${f}"`,
        py: (f) => `python "${f}"`,
        sh: (f) => `bash "${f}"`,
        ps1: (f) => `powershell -ExecutionPolicy Bypass -File "${f}"`,
        bat: (f) => `"${f}"`,
        rb: (f) => `ruby "${f}"`,
        go: (f) => `go run "${f}"`,
        rs: (f) => `rustc "${f}" -o "${f}.exe" && "${f}.exe"`,
        java: (f) => `javac "${f}" && java -cp "${tmpDir}" ${code.match(/class\s+(\w+)/)?.[1] || 'Main'}`,
        ts: (f) => `npx tsx "${f}"`
    };
    
    const fileName = `mimo_run_${Date.now()}.${ext}`;
    const filePath = path.join(tmpDir, fileName);
    
    try {
        fs.writeFileSync(filePath, code, 'utf-8');
        const cmdFn = cmdMap[ext];
        if (!cmdFn) return { success: false, error: `不支持的语言: ${language}` };
        
        const result = execSync(cmdFn(filePath), {
            timeout: 30000,
            encoding: 'utf-8',
            stdio: ['pipe', 'pipe', 'pipe']
        });
        
        return { success: true, output: result || '(无输出)' };
    } catch (e) {
        return { success: false, error: e.stderr || e.message };
    } finally {
        try { fs.unlinkSync(filePath); } catch {}
        try { fs.unlinkSync(filePath + '.exe'); } catch {}
    }
});

ipcMain.handle('git-status', async (event, dirPath) => {
    const { execSync } = require('child_process');
    try {
        const status = execSync('git status --porcelain', { cwd: dirPath, encoding: 'utf-8' });
        const branch = execSync('git branch --show-current', { cwd: dirPath, encoding: 'utf-8' }).trim();
        const log = execSync('git log --oneline -10', { cwd: dirPath, encoding: 'utf-8' });
        const diff = execSync('git diff --stat', { cwd: dirPath, encoding: 'utf-8' });
        
        const files = status.split('\n').filter(Boolean).map(line => {
            const status = line.substring(0, 2).trim();
            const file = line.substring(3);
            return { status, file };
        });
        
        return {
            success: true,
            branch,
            files,
            log: log.trim().split('\n'),
            diff: diff.trim()
        };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

ipcMain.handle('git-commit', async (event, dirPath, message) => {
    const { execSync } = require('child_process');
    try {
        execSync('git add -A', { cwd: dirPath });
        execSync(`git commit -m "${message.replace(/"/g, '\\"')}"`, { cwd: dirPath });
        return { success: true };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

ipcMain.handle('git-diff', async (event, dirPath, file) => {
    const { execSync } = require('child_process');
    try {
        const diff = execSync(`git diff "${file}"`, { cwd: dirPath, encoding: 'utf-8' });
        return { success: true, diff };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

ipcMain.handle('search-files', async (event, dirPath, query) => {
    const results = [];
    const maxResults = 50;
    
    function searchDir(dir, depth) {
        if (depth > 5 || results.length >= maxResults) return;
        try {
            const items = fs.readdirSync(dir, { withFileTypes: true });
            for (const item of items) {
                if (results.length >= maxResults) return;
                const fullPath = path.join(dir, item.name);
                if (item.isDirectory()) {
                    if (item.name.toLowerCase().includes(query.toLowerCase())) {
                        results.push({ name: item.name, path: fullPath, isDirectory: true });
                    }
                    searchDir(fullPath, depth + 1);
                } else {
                    if (item.name.toLowerCase().includes(query.toLowerCase())) {
                        results.push({ name: item.name, path: fullPath, isDirectory: false });
                    }
                }
            }
        } catch {}
    }
    
    searchDir(dirPath, 0);
    return results;
});