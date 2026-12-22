import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("webhook")
  .setDescription("Manage webhooks for the active application")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all webhooks"))
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a webhook")
      .addStringOption((opt) => opt.setName("webid").setDescription("Webhook ID").setRequired(true))
      .addStringOption((opt) => opt.setName("baseurl").setDescription("Webhook URL").setRequired(true))
      .addBooleanOption((opt) => opt.setName("authed").setDescription("Require authenticated user?").setRequired(true))
      .addStringOption((opt) => opt.setName("ua").setDescription("Optional User-Agent").setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete all webhooks"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.webhooks.getAll({ type: "fetchallwebhooks" });
        await sendDataEmbed(interaction, `${appName} — Webhooks`, res.data, "webhooks.json");
        break;
      }
      case "create": {
        const webid = interaction.options.getString("webid", true).trim();
        const baseurl = interaction.options.getString("baseurl", true).trim();
        const authed = interaction.options.getBoolean("authed", true) ? 1 : 0;
        const ua = interaction.options.getString("ua")?.trim();
        await client.webhooks.create({ type: "addwebhook", webid, baseurl, authed, ...(ua ? { ua } : {}) });
        await interaction.editReply({ embeds: [okEmbed("Webhook Created", `Created webhook \`${webid}\`.`)] });
        break;
      }
      case "delete-all": {
        await client.webhooks.deleteAll();
        await interaction.editReply({ embeds: [okEmbed("Webhooks Deleted", "All webhooks were deleted.")] });
        break;
      }
    }
  });
}
