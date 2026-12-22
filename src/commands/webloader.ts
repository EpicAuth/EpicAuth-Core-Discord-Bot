import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("webloader")
  .setDescription("Manage webloader buttons")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all webloader buttons"))
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a webloader button")
      .addStringOption((opt) => opt.setName("text").setDescription("Button text").setRequired(true))
      .addStringOption((opt) => opt.setName("value").setDescription("Button value").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a webloader button")
      .addStringOption((opt) => opt.setName("value").setDescription("Button value").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.webloader.getAll({ type: "fetchallbuttons" });
        await sendDataEmbed(interaction, `${appName} — Webloader Buttons`, res.data, "webloader.json");
        break;
      }
      case "create": {
        const text = interaction.options.getString("text", true).trim();
        const value = interaction.options.getString("value", true).trim();
        await client.webloader.create({ type: "addbutton", text, value });
        await interaction.editReply({ embeds: [okEmbed("Button Created", `Created button **${text}** (\`${value}\`).`)] });
        break;
      }
      case "delete": {
        const value = interaction.options.getString("value", true).trim();
        await client.webloader.delete({ value });
        await interaction.editReply({ embeds: [okEmbed("Button Deleted", `Deleted button \`${value}\`.`)] });
        break;
      }
    }
  });
}
