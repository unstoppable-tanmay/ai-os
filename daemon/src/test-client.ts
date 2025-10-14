import chalk from "chalk";
import { connect, JSONCodec, NatsConnection, RequestOptions } from "nats";
import { stdin as input, stdout as output } from "process";
import * as readline from "readline/promises";

// --- CONFIGURATION (Matches your Daemon setup) ---
const NATS_HOST = "localhost";
const NATS_PORT = 4222;
const NATS_SERVER_URL = `nats://${NATS_HOST}:${NATS_PORT}`;

const REQUEST_SUBJECT = "llm.query.request";
const STATUS_SUBJECT = "llm.status.updates";
const JSON_CODER = JSONCodec();

// --- STATE ---
let nc: NatsConnection;
const TIMEOUT_MS = 45000; // 45 seconds for LLM inference

/**
 * Initializes the NATS connection.
 */
async function connectNATS() {
  try {
    nc = await connect({ servers: NATS_SERVER_URL });
    console.log(
      chalk.bold.green(
        `[Client] Connected to NATS server at ${NATS_SERVER_URL}`
      )
    );

    // Optional: Subscribe to status updates from the daemon
    nc.subscribe(STATUS_SUBJECT, {
      callback: (err, m) => {
        if (err) return;
        const status = JSON_CODER.decode(m.data);
        console.log(chalk.yellow(`[DAEMON STATUS]: ${JSON.stringify(status)}`));
      },
    });
  } catch (error) {
    console.error(
      chalk.red.bold(
        `\n[FATAL] Failed to connect to NATS at ${NATS_SERVER_URL}`
      )
    );
    console.error(chalk.red(`Details: ${(error as Error).message}`));
    process.exit(1);
  }
}

/**
 * Sends a request to the Models Service and waits for a reply.
 * @param query The user's input string.
 */
async function sendQuery(query: string): Promise<void> {
  try {
    const payload = { query: query };
    const opts: RequestOptions = { timeout: TIMEOUT_MS };

    console.log(
      chalk.yellow(`[Client] Sending request to ${REQUEST_SUBJECT}...`)
    );

    // Use NATS request/reply pattern
    const response = await nc.request(
      REQUEST_SUBJECT,
      JSON_CODER.encode(payload),
      opts
    );

    const data = JSON_CODER.decode(response.data) as {
      response?: string;
      error?: string;
      details?: string;
    };

    if (data.error) {
      console.error(chalk.red.bold("\n--- Daemon ERROR ---"));
      console.error(chalk.red(`Error: ${data.error}`));
      console.error(chalk.red(`Details: ${data.details}`));
      console.error(chalk.bold.red("--------------------\n"));
    } else if (data.response) {
      console.log(chalk.bold.green("\n--- AI Response ---"));
      console.log(chalk.cyan(data.response));
      console.log(chalk.bold.green("-------------------\n"));
    } else {
      console.log(
        chalk.yellow("\n[Client] Received unexpected empty response.\n")
      );
    }
  } catch (error) {
    console.error(
      chalk.red.bold("\n[NATS Request Error] The request timed out or failed.")
    );
    console.error(chalk.red(`Details: ${(error as Error).message}\n`));
  }
}

/**
 * Main application loop for CLI interaction.
 */
async function runClient() {
  await connectNATS();

  console.log(chalk.bold.blue("--- LLM NATS Test Client Ready ---"));
  console.log(
    chalk.yellow("Type your message and press Enter. Type 'exit' to quit.")
  );

  const rl = readline.createInterface({ input, output });

  while (true) {
    const query = await rl.question(chalk.yellow.bold("YOU: "));

    if (query.toLowerCase() === "exit") {
      await nc.close();
      rl.close();
      break;
    }

    if (query.trim()) {
      await sendQuery(query);
    }
  }

  console.log(chalk.bold.blue("Client connection closed."));
}

runClient();
