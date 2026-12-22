import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("session")
  .setDescription("Manage active sessions")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all active sessions"))
  .addSubcommand((sub) =>
    sub
      .setName("kill")
      .setDescription("Kill a specific session")
      .addStringOption((opt) => opt.setName("sessid").setDescription("Session ID").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("kill-all").setDescription("Kill all active sessions"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.sessions.getAll();
        await sendDataEmbed(interaction, `${appName} — Sessions`, res.data, "sessions.json");
        break;
      }
      case "kill": {
        const sessid = interaction.options.getString("sessid", true).trim();
        await client.sessions.kill({ sessid });
        await interaction.editReply({ embeds: [okEmbed("Session Killed", `Killed session \`${sessid}\`.`)] });
        break;
      }
      case "kill-all": {
        await client.sessions.killAll();
        await interaction.editReply({ embeds: [okEmbed("All Sessions Killed", "All active sessions were terminated.")] });
        break;
      }
    }
  });
}
