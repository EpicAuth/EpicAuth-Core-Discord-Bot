import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("whitelist")
  .setDescription("Manage IP whitelists for the active application")
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Whitelist an IP address")
      .addStringOption((opt) => opt.setName("ip").setDescription("IP address").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Remove an IP from the whitelist")
      .addStringOption((opt) => opt.setName("ip").setDescription("IP address").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client }) => {
    const ip = interaction.options.getString("ip", true).trim();
    if (sub === "add") {
      await client.whitelist.create({ ip });
      await interaction.editReply({ embeds: [okEmbed("IP Whitelisted", `Whitelisted \`${ip}\`.`)] });
    } else {
      await client.whitelist.delete({ ip });
      await interaction.editReply({ embeds: [okEmbed("Whitelist Removed", `Removed \`${ip}\` from whitelist.`)] });
    }
  });
}
