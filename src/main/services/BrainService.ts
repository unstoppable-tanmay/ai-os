import { Ollama } from 'ollama';

// Define our model tiers
export const MODELS = {
    SLM: 'llama3.2:1b', // Fast, always on (router)
    WORKER: 'llama3.1:8b', // Capable, on-demand
    EMBEDDING: 'nomic-embed-text', // For memory
};

export class BrainService {
    private ollama: Ollama;

    constructor() {
        // defaults to localhost:11434
        this.ollama = new Ollama();
    }

    /**
     * Check if the required models are installed.
     * Returns a list of missing models.
     */
    async checkMissingModels(): Promise<string[]> {
        try {
            const list = await this.ollama.list();
            const installedNames = list.models.map((m) => m.name);

            const required = Object.values(MODELS);
            const missing = required.filter((req) => !installedNames.some(inst => inst.includes(req)));

            return missing;
        } catch (error) {
            console.error('Failed to connect to Ollama:', error);
            throw new Error('Ollama is not running or not accessible.');
        }
    }

    /**
     * Pull a model from the Ollama library.
     */
    async pullModel(modelName: string, onProgress?: (progress: number) => void) {
        const stream = await this.ollama.pull({ model: modelName, stream: true });

        for await (const part of stream) {
            if (part.total && part.completed) {
                const percent = (part.completed / part.total) * 100;
                if (onProgress) onProgress(percent);
            }
        }
    }

    /**
     * The "Router" function.
     * Uses the SLM to decide if a task is simple or complex.
     */
    async routeTask(prompt: string): Promise<'SIMPLE' | 'COMPLEX'> {
        // In a real implementation, we would ask the SLM to classify the prompt.
        // For MVP, we might just use length or keywords, but let's try a simple prompt.
        try {
            const response = await this.ollama.generate({
                model: MODELS.SLM,
                prompt: `Classify this task as SIMPLE (quick answer) or COMPLEX (needs reasoning/coding). Respond with only one word.\nTask: ${prompt}`,
                stream: false,
            });

            const answer = response.response.trim().toUpperCase();
            return answer.includes('COMPLEX') ? 'COMPLEX' : 'SIMPLE';
        } catch (e) {
            // Fallback if SLM fails
            return 'SIMPLE';
        }
    }

    /**
     * Generate a response based on the task complexity.
     */
    async processInput(prompt: string): Promise<string> {
        // 1. Route
        const complexity = await this.routeTask(prompt);
        const model = complexity === 'COMPLEX' ? MODELS.WORKER : MODELS.SLM;

        console.log(`Routing task to ${model} (${complexity})`);

        // 2. Generate
        const response = await this.ollama.generate({
            model: model,
            prompt: prompt,
            stream: false, // For MVP simple response
        });

        return response.response;
    }

    /**
     * Generate embeddings for memory
     */
    async embed(text: string): Promise<number[]> {
        const response = await this.ollama.embeddings({
            model: MODELS.EMBEDDING,
            prompt: text,
        });
        return response.embedding;
    }
}
