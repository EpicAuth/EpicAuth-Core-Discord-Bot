import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("sub")
  .setDescription("Manage subscription tiers and user subscriptions")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all subscriptions"))
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a subscription tier")
      .addStringOption((opt) => opt.setName("name").setDescription("Subscription name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("level").setDescription("Tier level").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update")
      .setDescription("Update a subscription tier level")
      .addStringOption((opt) => opt.setName("sub").setDescription("Subscription name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("level").setDescription("New level").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("count")
      .setDescription("Count users with a subscription")
      .addStringOption((opt) => opt.setName("name").setDescription("Subscription name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("extend")
      .setDescription("Extend or grant a subscription for a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("sub").setDescription("Subscription name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("expiry").setDescription("Days to add").setRequired(true).setMinValue(1)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("pause")
      .setDescription("Pause a subscription")
      .addStringOption((opt) => opt.setName("subscription").setDescription("Subscription name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("unpause")
      .setDescription("Unpause a subscription")
      .addStringOption((opt) => opt.setName("subscription").setDescription("Subscription name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("revoke")
      .setDescription("Remove a subscription from a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("sub").setDescription("Subscription name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a subscription tier from the app")
      .addStringOption((opt) => opt.setName("name").setDescription("Subscription name").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.subscriptions.getAll();
        await sendDataEmbed(interaction, `${appName} — Subscriptions`, res.data, "subscriptions.json");
        break;
      }
      case "create": {
        const name = interaction.options.getString("name", true).trim();
        const level = interaction.options.getInteger("level", true);
        await client.subscriptions.create({ name, level });
        await interaction.editReply({ embeds: [okEmbed("Subscription Created", `Created **${name}** (level ${level}).`)] });
        break;
      }
      case "update": {
        const subName = interaction.options.getString("sub", true).trim();
        const level = interaction.options.getInteger("level", true);
        await client.subscriptions.update({ sub: subName, level });
        await interaction.editReply({ embeds: [okEmbed("Subscription Updated", `Updated **${subName}** to level ${level}.`)] });
        break;
      }
      case "count": {
        const name = interaction.options.getString("name", true).trim();
        const res = await client.subscriptions.count({ name });
        await sendDataEmbed(interaction, `Subscription Count — ${name}`, res.data, "sub-count.json");
        break;
      }
      case "extend": {
        const user = interaction.options.getString("user", true).trim();
        const subName = interaction.options.getString("sub", true).trim();
        const expiry = interaction.options.getInteger("expiry", true);
        await client.subscriptions.extend({ user, sub: subName, expiry });
        await interaction.editReply({ embeds: [okEmbed("Subscription Extended", `Extended **${subName}** for **${user}** by ${expiry} day(s).`)] });
        break;
      }
      case "pause": {
        const subscription = interaction.options.getString("subscription", true).trim();
        await client.subscriptions.pause({ subscription });
        await interaction.editReply({ embeds: [okEmbed("Subscription Paused", `Paused **${subscription}**.`)] });
        break;
      }
      case "unpause": {
        const subscription = interaction.options.getString("subscription", true).trim();
        await client.subscriptions.unpause({ subscription });
        await interaction.editReply({ embeds: [okEmbed("Subscription Unpaused", `Unpaused **${subscription}**.`)] });
        break;
      }
      case "revoke": {
        const user = interaction.options.getString("user", true).trim();
        const subName = interaction.options.getString("sub", true).trim();
        await client.subscriptions.deleteUser({ user, sub: subName });
        await interaction.editReply({ embeds: [okEmbed("Subscription Revoked", `Revoked **${subName}** from **${user}**.`)] });
        break;
      }
      case "delete": {
        const name = interaction.options.getString("name", true).trim();
        await client.subscriptions.deleteApp({ name });
        await interaction.editReply({ embeds: [okEmbed("Subscription Deleted", `Deleted subscription **${name}**.`)] });
        break;
      }
    }
  });
}
