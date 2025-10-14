import { LlamaCpp } from "@langchain/community/llms/llama_cpp";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { OllamaEmbeddings } from "@langchain/ollama";
import chalk from "chalk";
import path from "path";
// --- CONFIGURATION & INTERFACES ---

export interface RouteDecision {
  route: "GENERATIVE" | "PROCEDURAL" | "LIGHTWEIGHT";
  keywords: string[];
  confidence: number;
}

export interface MemoryConfig {
  nanoLlmPath: string; // Used for summarization and vector embeddings
  chromaPath: string; // Local directory for ChromaDB storage
}

export interface MemoryContext {
  proceduralPrompt: string;
  semanticSummary: string;
  recentHistory: BaseMessage[];
}

const DEFAULT_PROCEDURAL_PROMPT = `You are a precise, context-aware system assistant. Always follow these rules: 1. Answer with procedural clarity. 2. Use the retrieved context (LTM) for facts. 3. Format code strictly in Markdown.`;
const CHROMA_COLLECTION_NAME = "llm_long_term_memory";

export class MemoryService {
  private stmHistory: BaseMessage[] = []; // Short-Term Memory (Active Conversation)
  private semanticLtm: Chroma; // Long-Term Memory (Vector Store)
  private summarizerLlm: LlamaCpp; // Nano LLM for Summarization
  private embeddingModel: OllamaEmbeddings; // For RAG and LTM indexing
  private readonly MAX_STM_TOKENS = 2000;
  private readonly MAX_RAG_TOKENS = 1000;

  // Fixed: Procedural Memory and Periodic/Episodic Memory storage locations
  private proceduralMemory: string = DEFAULT_PROCEDURAL_PROMPT;
  private episodicMemory: string[] = [];
  private periodicMemory = ""; // Example: Last login time, System uptime, etc.

  constructor(
    config: MemoryConfig,
    private llms: { [key: string]: LlamaCpp }
  ) {
    this.summarizerLlm = llms["NANO_LLM"];
    this.embeddingModel = new OllamaEmbeddings({
      model: path.basename(config.nanoLlmPath), // Assumes model name is file name
      baseUrl: "http://localhost:11434", // CRITICAL: Ollama is often the preferred embedding provider
    });

    // Initialize ChromaDB for Long-Term Memory (LTM)
    this.semanticLtm = new Chroma(this.embeddingModel, {
      collectionName: CHROMA_COLLECTION_NAME,
      url: config.chromaPath, // Using a local path for storage
    });
  }

  /**
   * Updates STM and triggers LTM compression if necessary (Sliding Window + Summarization).
   */
  public async updateSTM(
    userMessage: string,
    aiResponse?: string
  ): Promise<void> {
    this.stmHistory.push(new HumanMessage(userMessage));
    if (aiResponse) {
      this.stmHistory.push(new AIMessage(aiResponse));
    }

    // --- Sliding Window + Summarization Logic ---
    const currentTokenEstimate =
      this.stmHistory.reduce((sum, msg) => sum + msg.content.length, 0) / 4;

    if (currentTokenEstimate > this.MAX_STM_TOKENS) {
      console.log(
        chalk.yellow(
          `[Memory] STM exceeding limit. Triggering Nano-LLM summarization.`
        )
      );

      // 1. Identify the oldest chunk (e.g., the first 5 messages)
      const oldestChunk = this.stmHistory.slice(0, 5);
      this.stmHistory = this.stmHistory.slice(5); // Slide the window forward

      // 2. Prepare for summarization/LTM indexing (Episodic Memory creation)
      const chunkText = oldestChunk
        .map((msg) => `${msg.constructor.name}: ${msg.content}`)
        .join("\n");

      // 3. Summarize using the Nano LLM
      const summaryPrompt = `Analyze this conversation chunk for critical facts, key decisions, or user preferences. Output a single sentence summary. Conversation: ${chunkText}`;
      const summary = await this.summarizerLlm.invoke(summaryPrompt);

      // 4. Index summary into LTM (Semantic Memory)
      await this.semanticLtm.addDocuments([
        {
          pageContent: summary,
          metadata: { timestamp: Date.now(), source: "conversation" },
        },
      ]);
      this.episodicMemory.push(summary); // Store for episodic recall example

      console.log(
        chalk.green(
          `[Memory] History condensed and indexed into LTM. History size: ${this.stmHistory.length}`
        )
      );
    }
  }

  /**
   * RAG (Retrieval-Augmented Generation) function: retrieves relevant context from LTM.
   */
  public async retrieveContext(query: string): Promise<MemoryContext> {
    console.log(chalk.bgGreen("reached memory service retrieveContext"));
    // 1. Retrieve most relevant facts (RAG)
    const docs = await this.semanticLtm.similaritySearch(query, 3); // Get 3 top relevant documents

    const semanticContext = docs.map((doc) => doc.pageContent).join("\n---\n");

    return {
      proceduralPrompt: this.proceduralMemory,
      semanticSummary: semanticContext,
      recentHistory: this.stmHistory,
    };
  }

  /**
   * Helper to set Procedural Memory (e.g., loaded from a configuration file at startup).
   */
  public setProceduralMemory(rules: string) {
    this.proceduralMemory = rules;
  }

  // In a real app, you would have separate functions to update Periodic/Episodic Memory
  // based on background daemons (e.g., system uptime change, critical errors, etc.)
}
