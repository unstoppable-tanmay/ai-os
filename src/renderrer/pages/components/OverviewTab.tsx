import { Activity, Brain, Database, HardDrive } from "lucide-react";
import { useDashboard } from '../context/DashboardContext';
import { Card, Stat } from './ui/Shared';

const OverviewTab = () => {
    const { recentMemories } = useDashboard();

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="grid grid-cols-3 gap-4">
                <Card className="rounded-2xl border-none bg-[#171717]/50 hover:bg-[#171717] transition-colors">
                    <Stat label="Memory Usage" value="1.2 GB" icon={HardDrive} />
                </Card>
                <Card className="rounded-2xl border-none bg-[#171717]/50 hover:bg-[#171717] transition-colors">
                    <Stat label="Active Context" value="VS Code" icon={Activity} />
                </Card>
                <Card className="rounded-2xl border-none bg-[#171717]/50 hover:bg-[#171717] transition-colors">
                    <Stat label="LTM Items" value={`${recentMemories.length} Items`} icon={Brain} />
                </Card>
            </div>

            <div className="grid grid-cols-2 gap-6">
                <Card className="h-80 rounded-3xl border-none bg-[#171717]">
                    <h3 className="text-sm font-medium mb-6 flex items-center gap-2 text-[#a3a3a3]">
                        <Activity size={16} />
                        System Activity
                    </h3>
                    <div className="h-48 flex items-center justify-center text-[#404040] text-sm border-2 border-dashed border-[#262626] rounded-xl mx-4">
                        [Graph Placeholder]
                    </div>
                </Card>

                <Card className="h-80 rounded-3xl border-none bg-[#171717] flex flex-col">
                    <h3 className="text-sm font-medium mb-4 flex items-center gap-2 text-[#a3a3a3]">
                        <Database size={16} />
                        Recent Memories
                    </h3>
                    <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                        {recentMemories.length > 0 ? (
                            recentMemories.map((mem, i) => (
                                <div key={i} className="text-sm p-3 bg-[#262626]/50 rounded-xl text-[#e5e5e5] hover:bg-[#262626] transition-colors">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] text-[#a3a3a3] uppercase tracking-wider">{new Date(mem.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    {mem.text}
                                </div>
                            ))
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-[#404040]">
                                <Brain size={24} className="mb-2 opacity-50" />
                                <p className="text-xs">No memories stored yet.</p>
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default OverviewTab;
