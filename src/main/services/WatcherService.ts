import { spawn } from 'child_process';
import * as path from 'path';
import SelectionHook from 'selection-hook';

export class WatcherService {
    private hook: SelectionHook;
    private debounceTimer: NodeJS.Timeout | null = null;

    constructor() {
        console.log("WatcherService initialized");
        this.hook = new SelectionHook();
        this.startHook();
    }

    private startHook() {
        try {
            this.hook.on('text-selection', (data) => {
                if (data.text) {
                    console.log(`[Selection Hook] Selected Text: "${data.text}"`);
                }
            });

            this.hook.on('key-down', (data) => {
                // console.log(`[Selection Hook] Key Down: ${data.uniKey} (Sys: ${data.sys})`);

                // Ignore modifier keys and shortcuts
                const ignoredKeys = ['Control', 'Shift', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape'];
                if (data.sys || ignoredKeys.includes(data.uniKey)) {
                    return;
                }

                // Debounce context fetching
                if (this.debounceTimer) clearTimeout(this.debounceTimer);

                // Trigger fetch after 1 second of inactivity or immediately on Enter
                if (data.uniKey === 'Enter') {
                    console.log("[Watcher] Enter pressed");
                    this.fetchFocusedText();
                } else {
                    this.debounceTimer = setTimeout(() => {
                        console.log("[Watcher] Debounce timer fired");
                        this.fetchFocusedText();
                    }, 1000);
                }
            });

            this.hook.on('error', (err) => {
                console.error("[Selection Hook] Error:", err);
            });

            const success = this.hook.start();
            if (success) {
                console.log("Global selection hook started successfully");
            } else {
                console.error("Failed to start global selection hook");
            }
        } catch (error) {
            console.error("Error starting selection hook:", error);
        }
    }

    private fetchFocusedText() {
        // Assuming running from project root in dev environment
        const exePath = path.join(process.cwd(), 'src/main/native/bin/Debug/net10.0-windows/NativeAutomation.exe');

        // console.log(`[Watcher] Fetching text using: ${exePath}`);
        const child = spawn(exePath);

        let output = '';

        child.stdout.on('data', (data) => {
            output += data.toString();
        });

        child.stderr.on('data', (data) => {
            console.error(`[Watcher] Native Error: ${data.toString()}`);
        });

        child.on('close', (code) => {
            const text = output.trim();
            if (text) {
                console.log(`[Watcher] Focused Input Text: "${text}"`);
            } else {
                // console.log("[Watcher] No text found in focused element.");
            }
        });
    }

    // private triggerSelectAll() { ... } // Removed in favor of fetchFocusedText

    public stop() {
        if (this.hook) {
            this.hook.stop();
            console.log("Global selection hook stopped");
        }
    }
}