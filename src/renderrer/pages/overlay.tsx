import { clsx, type ClassValue } from "clsx";
import { X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const Overlay = () => {
    const [query, setQuery] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // Auto-focus input when window opens
        inputRef.current?.focus();

        // Listen for "show" event to refocus
        const handleFocus = () => {
            setQuery('');
            inputRef.current?.focus();
        };
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const handleKeyDown = async (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && query.trim()) {
            setIsThinking(true);
            try {
                // Send to Brain
                const response = await window.ai.generate(query);
                // For now, just log or show a notification. 
                // In a real app, we might expand the window to show the result.
                console.log("AI Response:", response);

                // Reset
                setQuery('');
                // Hide window after command (optional, or keep open for result)
                // window.ai.hideOverlay(); // We need to implement this
            } catch (error) {
                console.error(error);
            } finally {
                setIsThinking(false);
            }
        }
        if (e.key === 'Escape') {
            // Hide window
            window.core.hideOverlay();
        }
    };

    return (
        <div className="h-screen w-screen flex items-center justify-center bg-transparent">
            <div className="w-[600px] bg-[#171717]/90 backdrop-blur-xl border border-[#404040] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">

                <div className="flex items-center p-4 gap-4">
                    <div className={cn("p-2 rounded-lg transition-colors", isThinking ? "bg-blue-500/20 text-blue-400 animate-pulse" : "bg-[#262626] text-white")}>
                        &#10022;
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask AI anything..."
                        className="flex-1 bg-transparent border-none outline-none text-xl text-white placeholder:text-[#525252] font-medium"
                        autoFocus
                    />

                    <button className="text-[#525252] hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Context / Hints (Optional) */}
                <div className="bg-[#0a0a0a]/50 px-4 py-2 flex items-center justify-between text-[10px] text-[#525252] border-t border-[#262626]">
                    <div className="flex gap-2">
                        <span className="bg-[#262626] px-1.5 py-0.5 rounded">Context: None</span>
                        <span className="bg-[#262626] px-1.5 py-0.5 rounded">Model: SLM</span>
                    </div>
                    <div className="flex gap-2">
                        <span>↵ to send</span>
                        <span>esc to close</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Overlay;
