import { ExposedInMainWorld } from "../../main/preload";
import MemoryTab from "./components/MemoryTab";
import ModelsTab from "./components/ModelsTab";
import NavigationTray from "./components/NavigationTray";
import OverviewTab from "./components/OverviewTab";
import { cn } from "./components/ui/Shared";
import { DashboardProvider, useDashboard } from "./context/DashboardContext";

declare global {
  interface Window extends ExposedInMainWorld { }
}

const DashboardContent = () => {
  const { activeTab, systemStatus } = useDashboard();

  return (
    <div className="flex h-screen w-screen bg-[#0a0a0a] text-white selection:bg-white selection:text-black font-sans">

      {/* Sidebar Navigation */}
      <NavigationTray />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">

        {/* Header */}
        <div className="p-8 pb-4 flex items-center justify-between z-10">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              AI_OS
            </h1>
            <p className="text-sm text-[#a3a3a3] mt-1">Local Intelligence Layer</p>
          </div>
          <div className="flex items-center gap-2 text-xs bg-[#171717] px-3 py-1.5 rounded-full">
            <div className={cn("w-2 h-2 rounded-full", systemStatus.status === 'Operational' ? "bg-green-500" : "bg-red-500")} />
            {systemStatus.status}
          </div>
        </div>

        {/* Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-8 pt-0 pb-24">
          {activeTab === 'overview' && <OverviewTab />}
          {activeTab === 'models' && <ModelsTab />}
          {activeTab === 'memory' && <MemoryTab />}
        </div>

      </div>
    </div>
  );
};

const Dashboard = () => {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  );
};

export default Dashboard;
