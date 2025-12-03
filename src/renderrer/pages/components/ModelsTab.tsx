import { Cpu, Download } from "lucide-react";
import { useDashboard } from '../context/DashboardContext';
import { Badge, Card } from './ui/Shared';

const ModelsTab = () => {
    const { systemStatus, pullProgress, handlePull } = useDashboard();

    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <h2 className="text-xl font-medium mb-6">Model Management</h2>

            <div className="space-y-4">
                {['llama3.2:1b', 'llama3.1:8b', 'nomic-embed-text'].map(model => {
                    const isMissing = systemStatus.missing.includes(model);
                    const progress = pullProgress[model];

                    return (
                        <Card key={model} className="flex items-center justify-between rounded-2xl border-none bg-[#171717] p-6">
                            <div className="flex items-center gap-5">
                                <div className="p-3 bg-[#262626] rounded-xl">
                                    <Cpu size={24} className="text-white" />
                                </div>
                                <div>
                                    <p className="font-medium text-lg">{model}</p>
                                    <p className="text-sm text-[#a3a3a3]">
                                        {model.includes('1b') ? 'SLM Router' : model.includes('embed') ? 'Memory Embeddings' : 'Worker Model'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                {progress !== undefined && progress < 100 ? (
                                    <div className="flex items-center gap-3 bg-[#262626] px-4 py-2 rounded-full">
                                        <div className="w-24 h-1.5 bg-[#404040] rounded-full overflow-hidden">
                                            <div className="h-full bg-white transition-all duration-300" style={{ width: `${progress}%` }} />
                                        </div>
                                        <span className="text-xs font-mono">{Math.round(progress)}%</span>
                                    </div>
                                ) : isMissing ? (
                                    <button
                                        onClick={() => handlePull(model)}
                                        className="flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-medium rounded-full hover:bg-gray-200 transition-colors"
                                    >
                                        <Download size={16} />
                                        Install
                                    </button>
                                ) : (
                                    <Badge active>INSTALLED</Badge>
                                )}
                            </div>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
};

export default ModelsTab;
