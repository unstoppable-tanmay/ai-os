import { BrowserWindow } from "electron";

export const createWindow = (
    mainWindow: BrowserWindow,
    MAIN_WINDOW_WEBPACK_ENTRY: string,
    MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string
): void => {
    // Create the browser window.
    mainWindow = new BrowserWindow({
        height: 600,
        width: 800,
        backgroundColor: "#0a0a0a",
        webPreferences: {
            preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
        },
        autoHideMenuBar: true,
    });

    // and load the index.html of the app.
    mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);

    // Open the DevTools.
    mainWindow.webContents.openDevTools();
};

export const createOverlayWindow = (
    overlayWindow: BrowserWindow,
    MAIN_WINDOW_WEBPACK_ENTRY: string,
    MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string
): void => {
    overlayWindow = new BrowserWindow({
        height: 150,
        width: 650,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        show: false,
        webPreferences: {
            preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
        },
    });

    const overlayUrl = MAIN_WINDOW_WEBPACK_ENTRY + '#/overlay';
    overlayWindow.loadURL(overlayUrl);
};
