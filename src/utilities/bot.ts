import {
  Client,
  Collection,
  Events,
  GatewayIntentBits,
  MessageFlags,
  REST,
  Routes,
  type Interaction,
} from "discord.js";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import config from "../config";
import type { Command } from "../interfaces/Command";
import logger from "./logger";
import { errEmbed, respond } from "./reply";

export class DiscordBot {
  readonly client: Client;
  readonly commands = new Collection<string, Command>();

  constructor(private readonly token: string, private readonly clientId: string, private readonly guildId?: string) {
    this.client = new Client({
      intents: [GatewayIntentBits.Guilds],
    });
  }

  async loadCommands(): Promise<void> {
    const commandsDir = join(import.meta.dir, "..", "commands");
    const entries = await readdir(commandsDir, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".ts")) continue;
      const mod = (await import(join(commandsDir, entry.name))) as Partial<Command>;
      if (!mod.data || typeof mod.execute !== "function") {
        logger.warn(`Skipping ${entry.name}: missing data or execute export.`);
        continue;
      }
      this.commands.set(mod.data.name, mod as Command);
      logger.info(`Loaded command /${mod.data.name}`);
    }
  }

  async registerSlashCommands(): Promise<void> {
    const rest = new REST({ version: "10" }).setToken(this.token);
    const body = this.commands.map((cmd) => cmd.data.toJSON());

    if (this.guildId) {
      await rest.put(Routes.applicationGuildCommands(this.clientId, this.guildId), { body });
      logger.info(`Registered ${body.length} guild command(s) for guild ${this.guildId}.`);
    } else {
      await rest.put(Routes.applicationCommands(this.clientId), { body });
      logger.info(`Registered ${body.length} global command(s).`);
    }
  }

  private async handleInteraction(interaction: Interaction): Promise<void> {
    try {
      if (interaction.isChatInputCommand()) {
        const command = this.commands.get(interaction.commandName);
        if (!command) return;
        await command.execute(interaction);
        return;
      }

      if (interaction.isStringSelectMenu()) {
        const [commandName] = interaction.customId.split(":");
        const command = commandName ? this.commands.get(commandName) : undefined;
        if (command?.handleSelectMenu) {
          await command.handleSelectMenu(interaction);
        }
        return;
      }

      if (interaction.isButton()) {
        const [commandName] = interaction.customId.split(":");
        const command = commandName ? this.commands.get(commandName) : undefined;
        if (command?.handleButton) {
          await command.handleButton(interaction);
        }
      }
    } catch (error) {
      logger.error(`Interaction failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
      if (interaction.isRepliable()) {
        await respond(interaction, {
          embeds: [errEmbed("Unexpected Error", "Something went wrong while processing that command.")],
        }).catch(() => undefined);
      }
    }
  }

  async start(): Promise<void> {
    await this.loadCommands();
    await this.registerSlashCommands();

    this.client.once(Events.ClientReady, (readyClient) => {
      logger.info(`Logged in as ${readyClient.user.tag} (${readyClient.user.id})`);
    });

    this.client.on(Events.InteractionCreate, (interaction) => {
      void this.handleInteraction(interaction);
    });

    await this.client.login(this.token);
  }

  async stop(): Promise<void> {
    await this.client.destroy();
  }
}

export function createBotFromConfig(): DiscordBot {
  return new DiscordBot(config.discord.token, config.discord.clientId, config.discord.guildId || undefined);
}
