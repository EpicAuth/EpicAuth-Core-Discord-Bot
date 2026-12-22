import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("log")
  .setDescription("View or clear application logs")
  .addSubcommand((sub) => sub.setName("list").setDescription("Fetch all application logs"))
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete all application logs"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    if (sub === "list") {
      const res = await client.logs.getAll();
      await sendDataEmbed(interaction, `${appName} — Logs`, res.data, "logs.json");
    } else {
      await client.logs.deleteAll();
      await interaction.editReply({ embeds: [okEmbed("Logs Deleted", "All application logs were deleted.")] });
    }
  });
}
