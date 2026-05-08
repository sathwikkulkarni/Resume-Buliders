const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'Resume Builder',
    backgroundColor: '#16162a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    // Frameless title bar (optional — comment out for default OS chrome)
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    icon: path.join(__dirname, 'assets', 'icon.png'), // add your own icon here
  });

  mainWindow.loadFile('index.html');

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ── App lifecycle ──
app.whenReady().then(() => {
  createWindow();
  buildMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── Print / Save as PDF ──
ipcMain.handle('print-to-pdf', async () => {
  const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Resume as PDF',
    defaultPath: 'resume.pdf',
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
  });

  if (canceled || !filePath) return { success: false };

  try {
    const data = await mainWindow.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      marginsType: 1, // no margins (resume has its own padding)
    });
    const fs = require('fs');
    fs.writeFileSync(filePath, data);
    shell.openPath(filePath); // open the PDF after saving
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ── Native Print dialog ──
ipcMain.handle('print-native', () => {
  mainWindow.webContents.print(
    { silent: false, printBackground: true },
    (success, reason) => {
      if (!success) console.error('Print failed:', reason);
    }
  );
});

// ── App Menu ──
function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Save as PDF…',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow.webContents.send('trigger-pdf'),
        },
        {
          label: 'Print…',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow.webContents.send('trigger-print'),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Resume Builder',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              title: 'Resume Builder',
              message: 'Resume Builder v1.0.0',
              detail: 'Build beautiful resumes instantly.\nBuilt with Electron + HTML/CSS/JS.',
              buttons: ['OK'],
            });
          },
        },
      ],
    },
  ];

  // macOS: prepend app menu
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    });
  }

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
