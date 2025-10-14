import { LlamaCpp } from "@langchain/community/llms/llama_cpp";
import chalk from "chalk";
import fs from "fs";
import * as os from "os";
import * as path from "path";
import { z } from "zod";
import {
  MemoryContext,
  MemoryService,
  RouteDecision,
} from "./memory_service.ts";

// --- LLM AND ROUTER CONFIGURATION ---
const LLM_PATHS = {
  // LLama 3 8B or Mistral 7B (for main reasoning)
  GENERATIVE: path.resolve(
    process.cwd(),
    "models/mistral-7b-instruct-v0.2.Q4_K_M.gguf"
  ),
  // Code Llama/DeepSeek (for code/OS tasks)
  PROCEDURAL: path.resolve(
    process.cwd(),
    "models/gemma-3-1b-it-UD-Q8_K_XL.gguf"
  ),
  // Phi-3 Mini or similar (for routing/simple tasks/summarization)
  NANO_LLM: path.resolve(
    process.cwd(),
    "models/tinyllama-1.1b-chat-v1.0.Q8_0.gguf"
  ),
};

const RouteSchema = z.object({
  route: z
    .enum(["GENERATIVE", "PROCEDURAL", "LIGHTWEIGHT"])
    .describe("The designated model route for the user query."),
  keywords: z
    .array(z.string())
    .describe("3-5 keywords relevant to the query topic."),
});

// --- MAIN SERVICE CLASS ---

export class ModelsService {
  private llms: { [key: string]: LlamaCpp } = {};
  private memoryService: MemoryService;
  private routerLlm: LlamaCpp;
  private readonly BASE_THREADS = os.cpus().length;
  private readonly BASE_CONTEXT_SIZE = 4096;
  private readonly BASE_MAX_TOKENS = 512;

  constructor(chromaPath: string) {
    // 1. Initialize all models (CRITICAL: n_gpu_layers: 0 for CPU)
    for (const [key, modelPath] of Object.entries(LLM_PATHS)) {
      if (!fs.existsSync(modelPath)) {
        throw new Error(`Model file not found at path: ${modelPath}`);
      }
      this.llms[key] = new LlamaCpp({
        modelPath: modelPath,
        gpuLayers: 0,
        threads: this.BASE_THREADS,
        contextSize: this.BASE_CONTEXT_SIZE,
        maxTokens: key === "NANO_LLM" ? 128 : this.BASE_MAX_TOKENS, // Nano LLM needs small output limit
        temperature: 0.7,
      });
    }

    this.routerLlm = this.llms["NANO_LLM"]; // Use the smallest LLM for routing

    // 2. Initialize Memory Service and pass the LLMs needed for summarization
    this.memoryService = new MemoryService(
      {
        nanoLlmPath: LLM_PATHS.NANO_LLM,
        chromaPath,
      },
      this.llms
    );

    console.log(
      chalk.blue(
        `[ModelsService] All ${Object.keys(this.llms).length} models initialized and connected to MemoryService.`
      )
    );

    // 3. Set Initial Procedural Memory Rules
    this.memoryService.setProceduralMemory(
      "You are an expert Linux system administrator and programmer. Provide answers in clean, executable code blocks."
    );
  }

  /**
   * The SLM Router logic using structured JSON output.
   */
  private async routeQuery(query: string): Promise<RouteDecision> {
    const ROUTER_PROMPT = `Analyze the user query below and select the single BEST model route (GENERATIVE, PROCEDURAL, or LIGHTWEIGHT). 
        Always output ONLY a JSON object that strictly conforms to the provided schema.

        Query: ${query}`;

    try {
      // Use the router LLM instance for a fast classification
      const rawResponse = await this.routerLlm.invoke(ROUTER_PROMPT);
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      const rawJson = JSON.parse(jsonMatch ? jsonMatch[0] : rawResponse);
      return RouteSchema.parse(rawJson) as RouteDecision;
    } catch (e) {
      console.error(
        chalk.red("Routing failed, defaulting to GENERATIVE. Error:", e)
      );
      return {
        route: "GENERATIVE",
        keywords: ["fallback"],
        confidence: 0.1,
      } as RouteDecision;
    }
  }

  /**
   * Main exposed function: Orchestrates the LLM workflow.
   */
  public async processUserQuery(userQuery: string): Promise<string> {
    const startTotal = performance.now();

    // 1. ROUTE: Determine the intent using the SLM
    const routeDecision = await this.routeQuery(userQuery);
    const route = routeDecision.route;

    console.log(chalk.magenta(`[Router] -> Route: ${route}`));

    // 2. RETRIEVE MEMORY: Fetch context from LTM (RAG) and STM
    const memoryContext: MemoryContext =
      await this.memoryService.retrieveContext(userQuery);

    console.log(chalk.bgBlue(memoryContext));

    // 3. CONSTRUCT FULL PROMPT: Inject all memory components
    const fullPrompt = this.createInferencePrompt(
      userQuery,
      route,
      memoryContext
    );

    // 4. INFERENCE: Select and run the designated LLM
    const targetLlm = this.llms[route];

    const response = await targetLlm.invoke(fullPrompt);

    const endTotal = performance.now();

    // 5. UPDATE MEMORY: Store the user query and AI response in STM (may trigger summarization)
    await this.memoryService.updateSTM(userQuery, response);

    console.log(
      chalk.yellow(
        `[ModelsService] Total time: ${((endTotal - startTotal) / 1000).toFixed(2)}s`
      )
    );

    return response.trim();
  }

  /**
   * Compiles the full system prompt using all memory contexts.
   */
  private createInferencePrompt(
    query: string,
    route: RouteDecision["route"],
    context: MemoryContext
  ): string {
    const systemMessages: string[] = [
      `[SYSTEM ROLE: ${route} Model]`,
      `[PROCEDURAL MEMORY]: ${context.proceduralPrompt}`,
      `[LONG TERM MEMORY (LTM/RAG)]: ${context.semanticSummary || "No relevant long-term memory found."}`,
      `[RECENT CONVERSATION HISTORY]:`,
      ...context.recentHistory.map(
        (msg) => `${msg.constructor.name}: ${msg.content}`
      ),
      `[LATEST USER QUERY]: ${query}`,
      `AI:`,
    ];

    return systemMessages.join("\n");
  }

  // Expose memory service for external cleanup/debugging if needed
  public getMemoryService(): MemoryService {
    return this.memoryService;
  }
}
