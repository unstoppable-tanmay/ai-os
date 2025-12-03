import React, { createContext, useContext, useEffect, useState } from 'react';

interface SystemStatus {
    status: string;
    missing: string[];
}

interface DashboardContextType {
    activeTab: 'overview' | 'memory' | 'models' | 'skills' | 'settings';
    setActiveTab: (tab: 'overview' | 'memory' | 'models' | 'skills' | 'settings') => void;
    systemStatus: SystemStatus;
    pullProgress: Record<string, number>;
    recentMemories: any[];
    handlePull: (model: string) => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider = ({ children }: { children: React.ReactNode }) => {
    const [activeTab, setActiveTab] = useState<'overview' | 'memory' | 'models' | 'skills' | 'settings'>('overview');
    const [systemStatus, setSystemStatus] = useState<SystemStatus>({ status: 'Checking...', missing: [] });
    const [pullProgress, setPullProgress] = useState<Record<string, number>>({});
    const [recentMemories, setRecentMemories] = useState<any[]>([]);

    useEffect(() => {
        checkSystem();
        fetchRecentMemories();

        // Ensure window.ai exists before subscribing
        if (window.ai) {
            window.ai.onPullProgress(({ model, progress }) => {
                setPullProgress(prev => ({ ...prev, [model]: progress }));
            });
        }
    }, []);

    const checkSystem = async () => {
        if (!window.ai) return;
        try {
            const missing = await window.ai.checkModels();
            setSystemStatus({
                status: missing.length === 0 ? 'Operational' : 'Missing Models',
                missing
            });
        } catch (e) {
            setSystemStatus({ status: 'Offline', missing: [] });
        }
    };

    const fetchRecentMemories = async () => {
        if (!window.ai) return;
        try {
            const memories = await window.ai.getRecent();
            setRecentMemories(memories);
        } catch (e) {
            console.error("Failed to fetch memories", e);
        }
    };

    const handlePull = (model: string) => {
        if (window.ai) {
            window.ai.pullModel(model);
        }
    };

    return (
        <DashboardContext.Provider value={{
            activeTab,
            setActiveTab,
            systemStatus,
            pullProgress,
            recentMemories,
            handlePull
        }}>
            {children}
        </DashboardContext.Provider>
    );
};

export const useDashboard = () => {
    const context = useContext(DashboardContext);
    if (context === undefined) {
        throw new Error('useDashboard must be used within a DashboardProvider');
    }
    return context;
};
