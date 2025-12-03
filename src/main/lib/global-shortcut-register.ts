import { BrowserWindow, globalShortcut } from "electron";
import { createOverlayWindow } from "./create-windows";

export const registerGlobalShortcuts = (overlayWindow: BrowserWindow,
    MAIN_WINDOW_WEBPACK_ENTRY: string,
    MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: string,
    shortcutKey: string = 'CommandOrControl+Space'
) => {
    globalShortcut.register(shortcutKey, () => {
        if (overlayWindow) {
            if (overlayWindow.isVisible()) {
                overlayWindow.hide();
            } else {
                overlayWindow.show();
                overlayWindow.focus();
            }
        } else {
            createOverlayWindow(overlayWindow, MAIN_WINDOW_WEBPACK_ENTRY, MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY);
            overlayWindow?.show();
        }
    });
}