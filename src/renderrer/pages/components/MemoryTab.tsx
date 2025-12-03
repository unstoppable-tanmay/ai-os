import { Brain, RefreshCw, Search } from "lucide-react";
import { useDashboard } from '../context/DashboardContext';
import { Card } from './ui/Shared';

const MemoryTab = () => {
    const { recentMemories } = useDashboard();

    return (
        <div className="h-full flex flex-col max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium">Memory Graph</h2>
                <div className="flex gap-2">
                    <button className="p-2 bg-[#171717] rounded-lg hover:bg-[#262626] transition-colors"><RefreshCw size={18} /></button>
                    <button className="p-2 bg-[#171717] rounded-lg hover:bg-[#262626] transition-colors"><Search size={18} /></button>
                </div>
            </div>
            <Card className="flex-1 flex items-center justify-center border-none bg-[#171717] rounded-3xl">
                <div className="text-center">
                    <div className="w-20 h-20 bg-[#262626] rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                        <Brain size={40} className="text-[#a3a3a3]" />
                    </div>
                    <p className="text-[#a3a3a3] text-lg">Interactive 3D Memory Graph</p>
                    <p className="text-sm text-[#525252] mt-2">Visualizing {recentMemories.length} vector nodes</p>
                </div>
            </Card>
        </div>
    );
};

export default MemoryTab;
