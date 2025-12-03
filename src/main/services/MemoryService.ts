import * as fs from 'fs-extra';
import * as path from 'path';
import * as lancedb from 'vectordb';
import { BrainService } from './BrainService';

export interface MemoryItem {
    [key: string]: unknown; // Index signature for LanceDB compatibility
    id?: string;
    text: string;
    vector: number[];
    timestamp: number;
    type: 'conversation' | 'fact' | 'procedure';
    metadata?: string; // JSON string
}

export class MemoryService {
    private db: lancedb.Connection;
    private table: lancedb.Table;
    private brain: BrainService;
    private initialized = false;

    constructor(userDataPath: string, brain: BrainService) {
        this.brain = brain;
        const dbPath = path.join(userDataPath, 'ai-os-memory');
        fs.ensureDirSync(dbPath);

        this.init(dbPath);
    }

    private async init(dbPath: string) {
        try {
            this.db = await lancedb.connect(dbPath);

            const tableNames = await this.db.tableNames();
            if (tableNames.includes('memories')) {
                this.table = await this.db.openTable('memories');
            } else {
                console.log('Memory table does not exist yet. Will create on first write.');
            }
            this.initialized = true;
        } catch (error) {
            console.error('Failed to initialize MemoryService:', error);
        }
    }

    async addMemory(text: string, type: 'conversation' | 'fact' = 'conversation') {
        if (!this.initialized) await new Promise(resolve => setTimeout(resolve, 1000));

        const embedding = await this.brain.embed(text);

        const memory: MemoryItem = {
            text,
            vector: embedding,
            timestamp: Date.now(),
            type,
            metadata: '{}'
        };

        if (!this.table) {
            this.table = await this.db.createTable('memories', [memory]);
        } else {
            await this.table.add([memory]);
        }

        console.log(`Memory added: "${text.substring(0, 20)}..."`);
    }

    async search(query: string, limit: number = 5): Promise<MemoryItem[]> {
        if (!this.table) return [];

        const queryEmbedding = await this.brain.embed(query);

        const results = await this.table.search(queryEmbedding)
            .limit(limit)
            .execute();

        return results as unknown as MemoryItem[];
    }

    async getRecent(limit: number = 10): Promise<MemoryItem[]> {
        if (!this.table) return [];
        try {
            // Workaround: Search with a zero vector to get "any" results
            const dummyVector = new Array(768).fill(0);
            const results = await this.table.search(dummyVector)
                .limit(limit)
                .execute();
            return results as unknown as MemoryItem[];
        } catch (e) {
            console.error("Error fetching recent memories:", e);
            return [];
        }
    }
}
