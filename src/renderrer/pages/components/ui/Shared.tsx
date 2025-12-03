import { clsx, type ClassValue } from "clsx";
import React from "react";
import { twMerge } from "tailwind-merge";

// Utility for merging tailwind classes
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={cn("bg-[#171717] border border-[#404040] p-4", className)}>
        {children}
    </div>
);

export const Badge = ({ active, children }: { active: boolean; children: React.ReactNode }) => (
    <span className={cn("text-xs px-2 py-0.5 border", active ? "border-white text-white bg-white/10" : "border-[#404040] text-[#a3a3a3]")}>
        {children}
    </span>
);

export const Stat = ({ label, value, icon: Icon }: { label: string; value: string; icon: any }) => (
    <div className="flex items-center gap-3">
        <div className="p-2 bg-[#262626] border border-[#404040]">
            <Icon size={16} className="text-white" />
        </div>
        <div>
            <p className="text-xs text-[#a3a3a3] uppercase tracking-wider">{label}</p>
            <p className="text-sm font-medium text-white">{value}</p>
        </div>
    </div>
);
