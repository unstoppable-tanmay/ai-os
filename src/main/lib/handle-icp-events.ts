import { BrowserWindow, ipcMain } from "electron";
import { BrainService } from "../services/BrainService";
import { MemoryService } from "../services/MemoryService";

export const handleIpcEvents = (brain: BrainService, memory: MemoryService, overlayWindow: BrowserWindow) => {
    // AI Handlers
    ipcMain.handle('ai:generate', async (_, prompt) => {
        return await brain.processInput(prompt);
    });

    ipcMain.handle('ai:remember', async (_, text) => {
        return await memory.addMemory(text);
    });

    ipcMain.handle('ai:recall', async (_, query) => {
        return await memory.search(query);
    });

    ipcMain.handle('ai:get-recent', async () => {
        return await memory.getRecent();
    });

    ipcMain.handle('ai:check-models', async () => {
        return await brain.checkMissingModels();
    });

    ipcMain.handle('ai:pull-model', async (event, modelName) => {
        return await brain.pullModel(modelName, (progress) => {
            event.sender.send('ai:pull-progress', { model: modelName, progress });
        });
    });

    // Core
    ipcMain.handle('core:hide-overlay', async () => {
        if (overlayWindow) {
            overlayWindow.hide();
        }
    });
}