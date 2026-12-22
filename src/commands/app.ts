import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { buildAppDetailsEmbed, buildAppStatsEmbed } from "../utilities/embeds";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("app")
  .setDescription("Manage the active EpicAuth application")
  .addSubcommand((sub) => sub.setName("details").setDescription("Get application details"))
  .addSubcommand((sub) => sub.setName("stats").setDescription("Get application statistics"))
  .addSubcommand((sub) => sub.setName("settings").setDescription("Get application settings"))
  .addSubcommand((sub) => sub.setName("pause").setDescription("Pause the application"))
  .addSubcommand((sub) => sub.setName("unpause").setDescription("Unpause the application"))
  .addSubcommand((sub) =>
    sub
      .setName("addhash")
      .setDescription("Add an application hash")
      .addStringOption((opt) => opt.setName("hash").setDescription("Binary hash").setRequired(true))
      .addStringOption((opt) => opt.setName("name").setDescription("Optional label").setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName("resethash").setDescription("Reset all application hashes"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "details": {
        const res = await client.app.getDetails();
        await interaction.editReply({ embeds: [buildAppDetailsEmbed(appName, res.data)] });
        break;
      }
      case "stats": {
        const res = await client.app.getStats();
        await interaction.editReply({ embeds: [buildAppStatsEmbed(appName, res.data)] });
        break;
      }
      case "settings": {
        const res = await client.settings.get();
        await sendDataEmbed(interaction, `${appName} — Settings`, res.data, "app-settings.json");
        break;
      }
      case "pause": {
        await client.app.pause();
        await interaction.editReply({ embeds: [okEmbed("Application Paused", `**${appName}** has been paused.`)] });
        break;
      }
      case "unpause": {
        await client.app.unpause();
        await interaction.editReply({ embeds: [okEmbed("Application Unpaused", `**${appName}** has been unpaused.`)] });
        break;
      }
      case "addhash": {
        const hash = interaction.options.getString("hash", true).trim();
        const name = interaction.options.getString("name")?.trim();
        await client.app.createHash({ hash, ...(name ? { name } : {}) });
        await interaction.editReply({ embeds: [okEmbed("Hash Added", `Added hash \`${hash}\` to **${appName}**.`)] });
        break;
      }
      case "resethash": {
        await client.app.resetHash();
        await interaction.editReply({ embeds: [okEmbed("Hashes Reset", `All hashes for **${appName}** were reset.`)] });
        break;
      }
    }
  });
}
