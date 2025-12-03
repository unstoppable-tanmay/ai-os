import { Activity, Cpu, Database, Settings, Terminal } from "lucide-react";
import { useDashboard } from '../context/DashboardContext';
import { cn } from './ui/Shared';

const NavigationTray = () => {
    const { activeTab, setActiveTab } = useDashboard();

    const navItems = [
        { id: 'overview', icon: Activity, label: 'Overview' },
        { id: 'memory', icon: Database, label: 'Memory' },
        { id: 'models', icon: Cpu, label: 'Models' },
        { id: 'skills', icon: Terminal, label: 'Skills' },
    ];

    return (
        <div className="w-16 h-full bg-[#171717]/50 backdrop-blur-md border-r border-[#262626] flex flex-col items-center py-6 z-50">

            {/* Logo / Brand Icon Placeholder */}
            <div className="mb-8">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                    <div className="w-3 h-3 bg-black rounded-full" />
                </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 w-full px-3">
                {navItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as any)}
                        className={cn(
                            "flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 relative group outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                            activeTab === item.id
                                ? "bg-white text-black shadow-lg"
                                : "text-[#a3a3a3] hover:text-white hover:bg-[#262626]"
                        )}
                    >
                        <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 2} />

                        {/* Tooltip - Right side */}
                        <span className="absolute left-14 bg-[#262626] text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-[#404040] z-50">
                            {item.label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Settings at the bottom */}
            <div className="mt-auto px-3 w-full flex justify-center">
                <button
                    onClick={() => setActiveTab('settings')}
                    className={cn(
                        "flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 relative group outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                        activeTab === 'settings'
                            ? "bg-white text-black shadow-lg"
                            : "text-[#a3a3a3] hover:text-white hover:bg-[#262626]"
                    )}
                >
                    <Settings size={20} strokeWidth={activeTab === 'settings' ? 2.5 : 2} />
                    <span className="absolute left-14 bg-[#262626] text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-[#404040] z-50">
                        Settings
                    </span>
                </button>
            </div>
        </div>
    );
};

export default NavigationTray;
