import "dotenv/config";
import config from "./config";
import { createBotFromConfig } from "./utilities/bot";
import { disconnect } from "./utilities/db";
import logger from "./utilities/logger";

async function main(): Promise<void> {
  if (!config.discord.token || !config.discord.clientId) {
    logger.fatal("DISCORD_TOKEN and DISCORD_CLIENT_ID are required. Copy .env.example to .env and fill them in.");
    process.exit(1);
  }

  const bot = createBotFromConfig();
  await bot.start();

  const shutdown = async () => {
    logger.info("Shutting down...");
    await bot.stop();
    await disconnect();
    process.exit(0);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch((error) => {
  logger.fatal(`Failed to start bot: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
  process.exit(1);
});
