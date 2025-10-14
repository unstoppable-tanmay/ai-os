import chalk from "chalk";
import { ChildProcess, spawn } from "child_process";
import { connect, JSONCodec, NatsConnection } from "nats";
import * as path from "path";
import { ModelsService } from "./services/models_service.ts";

// --- NATS CONFIGURATION ---
const NATS_HOST = "localhost";
const NATS_PORT = 4222;
const NATS_SERVER_URL = `nats://${NATS_HOST}:${NATS_PORT}`;

const REQUEST_SUBJECT = "llm.query.request";
const STATUS_SUBJECT = "llm.status.updates";
const JSON_CODER = JSONCodec();

// --- SERVICE STATE ---
let modelsService: ModelsService;
let natsConnection: NatsConnection;
let natsServerProcess: ChildProcess | null = null;
let initializationTimeout: NodeJS.Timeout | null = null;

/**
 * Starts the embedded NATS server process.
 */
function startNatsServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const NATS_BINARY_PATH = "bin/nats-server";

    console.log(
      chalk.yellow(
        `[NATS Server] Attempting to start embedded NATS server on port ${NATS_PORT}...`
      )
    );

    natsServerProcess = spawn(
      NATS_BINARY_PATH,
      ["-p", NATS_PORT.toString(), "--js"],
      {
        stdio: "inherit", // Stream NATS server output to the console
        detached: true,
        // Ensure proper environment/path for finding the NATS binary
        env: { ...process.env, LLAMA_CPP_BACKEND: "cpu" },
      }
    );

    natsServerProcess.on("error", (err) => {
      console.error(
        chalk.red.bold(
          `[NATS Server] Failed to spawn: Is the 'nats-server' binary installed?`
        ),
        err
      );
      // If spawning fails, reject the promise to halt daemon startup
      reject(err);
    });

    // Wait a few seconds for the NATS server to initialize fully
    initializationTimeout = setTimeout(() => {
      console.log(
        chalk.green(
          `[NATS Server] Process started successfully (PID: ${natsServerProcess?.pid}).`
        )
      );
      resolve();
    }, 4000);

    // Important: Stop the process if the parent exits
    natsServerProcess.unref();
  });
}

/**
 * Main function to start the LLM Daemon and NATS listener.
 */
async function startDaemon() {
  try {
    // 1. START THE COMMUNICATION CHANNEL
    await startNatsServer();

    // 2. CONNECT AND INITIALIZE CORE SERVICES
    natsConnection = await connect({ servers: NATS_SERVER_URL });
    console.log(
      chalk.cyan(`[NATS Client] Connected to ${natsConnection.getServer()}`)
    );

    // CRITICAL: Initialize ModelsService (Loads all LLMs)
    const CHROMA_DB_PATH = path.resolve(process.cwd(), "chroma_db");
    modelsService = new ModelsService(CHROMA_DB_PATH);

    // 3. Set up Request/Reply Subscription
    const sub = natsConnection.subscribe(REQUEST_SUBJECT);
    console.log(
      chalk.bold.green(
        `[NDaemon] Listening for LLM requests on ${REQUEST_SUBJECT}`
      )
    );

    // Notify UI that service is READY
    natsConnection.publish(
      STATUS_SUBJECT,
      JSON_CODER.encode({
        status: "READY",
        message: "Daemon is online, NATS running, LLMs loaded.",
      })
    );

    for await (const m of sub) {
      const payload = JSON_CODER.decode(m.data) as { query: string };
      const query = payload.query;

      // Process the query using the models service
      try {
        const aiResponse = await modelsService.processUserQuery(query);
        if (m.reply) {
          m.respond(JSON_CODER.encode({ response: aiResponse }));
        }
      } catch (e) {
        console.error(chalk.red("Error during LLM inference:"), e);
        if (m.reply) {
          m.respond(
            JSON_CODER.encode({
              error: "Inference failed.",
              details: (e as Error).message,
            })
          );
        }
      }
    }
  } catch (e) {
    console.error(chalk.red.bold("FATAL STARTUP ERROR:"), e);
    process.exit(1);
  }
}

/**
 * Gracefully shuts down both the NATS server and the client connection.
 */
async function shutdown() {
  console.log(chalk.yellow("\n[Daemon] Graceful shutdown initiated."));
  if (natsConnection) await natsConnection.close();
  if (natsServerProcess && !natsServerProcess.killed) {
    // Use SIGTERM to cleanly kill the spawned process
    natsServerProcess.kill("SIGTERM");
    console.log(chalk.green("[Daemon] NATS server process terminated."));
  }
  process.exit(0);
}

// Global signal handling for graceful exit
process.on("SIGINT", shutdown); // Ctrl+C
process.on("SIGTERM", shutdown); // OS/Service Manager termination

startDaemon();
