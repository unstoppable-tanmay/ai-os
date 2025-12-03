import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('ai', {
    generate: (prompt: string) => ipcRenderer.invoke('ai:generate', prompt),
    remember: (text: string) => ipcRenderer.invoke('ai:remember', text),
    recall: (query: string) => ipcRenderer.invoke('ai:recall', query),
    getRecent: () => ipcRenderer.invoke('ai:get-recent'),
    checkModels: () => ipcRenderer.invoke('ai:check-models'),
    pullModel: (modelName: string) => ipcRenderer.invoke('ai:pull-model', modelName),
    onPullProgress: (callback: (data: { model: string, progress: number }) => void) => {
        ipcRenderer.on('ai:pull-progress', (_, data) => callback(data));
    },
});

contextBridge.exposeInMainWorld('core', {
    hideOverlay: () => ipcRenderer.invoke('core:hide-overlay')
});

export type ExposedInMainWorld = {
    ai: {
        generate: (prompt: string) => Promise<string>;
        remember: (text: string) => Promise<void>;
        recall: (query: string) => Promise<string[]>;
        getRecent: () => Promise<string[]>;
        checkModels: () => Promise<string[]>;
        pullModel: (modelName: string) => Promise<void>;
        onPullProgress: (callback: (data: { model: string, progress: number }) => void) => void;
    };
    core: {
        hideOverlay: () => void;
    }
}