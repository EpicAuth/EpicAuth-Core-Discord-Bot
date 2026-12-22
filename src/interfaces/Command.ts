import type {
  ButtonInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  SlashCommandBuilder,
  SlashCommandOptionsOnlyBuilder,
  SlashCommandSubcommandsOnlyBuilder,
  StringSelectMenuInteraction,
} from "discord.js";

export type SlashCommandDefinition =
  | SlashCommandBuilder
  | SlashCommandOptionsOnlyBuilder
  | SlashCommandSubcommandsOnlyBuilder;

export interface Command {
  data: SlashCommandDefinition;
  execute(interaction: ChatInputCommandInteraction): Promise<void>;
  handleSelectMenu?(interaction: StringSelectMenuInteraction): Promise<void>;
  handleButton?(interaction: ButtonInteraction): Promise<void>;
  toJSON?: () => RESTPostAPIChatInputApplicationCommandsJSONBody;
}
