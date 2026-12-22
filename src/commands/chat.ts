import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("chat")
  .setDescription("Manage chat channels and mutes")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all chat channels"))
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a chat channel")
      .addStringOption((opt) => opt.setName("name").setDescription("Channel name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("delay").setDescription("Slowmode delay in seconds").setRequired(false).setMinValue(0)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update")
      .setDescription("Update a chat channel's delay")
      .addStringOption((opt) => opt.setName("name").setDescription("Channel name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("delay").setDescription("Slowmode delay in seconds").setRequired(true).setMinValue(0)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("clear")
      .setDescription("Clear all messages in a channel")
      .addStringOption((opt) => opt.setName("name").setDescription("Channel name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a chat channel")
      .addStringOption((opt) => opt.setName("name").setDescription("Channel name").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("mutes").setDescription("List muted users"))
  .addSubcommand((sub) =>
    sub
      .setName("mute")
      .setDescription("Mute a user in chat")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addIntegerOption((opt) => opt.setName("time").setDescription("Mute duration in seconds").setRequired(true).setMinValue(1)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("unmute")
      .setDescription("Unmute a user in chat")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.channels.getChats();
        await sendDataEmbed(interaction, `${appName} — Channels`, res.data, "channels.json");
        break;
      }
      case "create": {
        const name = interaction.options.getString("name", true).trim();
        const delay = interaction.options.getInteger("delay") ?? undefined;
        await client.channels.create({ name, ...(delay !== undefined ? { delay } : {}) });
        await interaction.editReply({ embeds: [okEmbed("Channel Created", `Created channel **${name}**.`)] });
        break;
      }
      case "update": {
        const name = interaction.options.getString("name", true).trim();
        const delay = interaction.options.getInteger("delay", true);
        await client.channels.update({ name, delay });
        await interaction.editReply({ embeds: [okEmbed("Channel Updated", `Updated **${name}** delay to ${delay}s.`)] });
        break;
      }
      case "clear": {
        const name = interaction.options.getString("name", true).trim();
        await client.channels.clearMessages({ name });
        await interaction.editReply({ embeds: [okEmbed("Channel Cleared", `Cleared messages in **${name}**.`)] });
        break;
      }
      case "delete": {
        const name = interaction.options.getString("name", true).trim();
        await client.channels.delete({ name });
        await interaction.editReply({ embeds: [okEmbed("Channel Deleted", `Deleted channel **${name}**.`)] });
        break;
      }
      case "mutes": {
        const res = await client.channels.getMutedUsers();
        await sendDataEmbed(interaction, `${appName} — Muted Users`, res.data, "mutes.json");
        break;
      }
      case "mute": {
        const user = interaction.options.getString("user", true).trim();
        const time = interaction.options.getInteger("time", true);
        await client.channels.muteUser({ user, time });
        await interaction.editReply({ embeds: [okEmbed("User Muted", `Muted **${user}** for ${time}s.`)] });
        break;
      }
      case "unmute": {
        const user = interaction.options.getString("user", true).trim();
        await client.channels.unmuteUser({ user });
        await interaction.editReply({ embeds: [okEmbed("User Unmuted", `Unmuted **${user}**.`)] });
        break;
      }
    }
  });
}
