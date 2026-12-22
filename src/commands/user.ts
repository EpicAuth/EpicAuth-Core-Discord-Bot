import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { buildUserInfoEmbed } from "../utilities/embeds";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("user")
  .setDescription("Manage users of the active EpicAuth application")
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a new user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("pass").setDescription("Password").setRequired(true))
      .addStringOption((opt) => opt.setName("sub").setDescription("Subscription name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("expiry").setDescription("Duration in days").setRequired(true).setMinValue(1)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("info")
      .setDescription("Get user details")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("list").setDescription("List all usernames"))
  .addSubcommand((sub) =>
    sub
      .setName("verify")
      .setDescription("Verify if a user exists")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("delete-expired").setDescription("Delete all expired users"))
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete ALL users"))
  .addSubcommand((sub) =>
    sub
      .setName("ban")
      .setDescription("Ban a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("reason").setDescription("Ban reason").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("unban")
      .setDescription("Unban a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("pause")
      .setDescription("Pause a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("unpause")
      .setDescription("Unpause a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("reset")
      .setDescription("Reset a user's HWID")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("reset-all").setDescription("Reset HWID for all users"))
  .addSubcommand((sub) =>
    sub
      .setName("add-hwid")
      .setDescription("Add an HWID to a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("hwid").setDescription("HWID string").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("del-hwid")
      .setDescription("Delete an HWID")
      .addStringOption((opt) => opt.setName("hwid").setDescription("HWID string").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("cooldown")
      .setDescription("Set HWID reset cooldown for a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addIntegerOption((opt) => opt.setName("cooldown").setDescription("Cooldown in seconds").setRequired(true).setMinValue(0)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("subtract")
      .setDescription("Subtract time from a user's subscription")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("sub").setDescription("Subscription name").setRequired(true))
      .addIntegerOption((opt) => opt.setName("seconds").setDescription("Seconds to subtract").setRequired(true).setMinValue(1)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("subscription")
      .setDescription("Get a user's subscription info")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("reset-password")
      .setDescription("Reset a user's password")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("pass").setDescription("New password").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update-username")
      .setDescription("Change a user's username")
      .addStringOption((opt) => opt.setName("current").setDescription("Current username").setRequired(true))
      .addStringOption((opt) => opt.setName("new").setDescription("New username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update-email")
      .setDescription("Update a user's email")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("email").setDescription("New email").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "create": {
        const user = interaction.options.getString("user", true).trim();
        const pass = interaction.options.getString("pass", true);
        const subName = interaction.options.getString("sub", true).trim();
        const expiry = interaction.options.getInteger("expiry", true);
        await client.users.create({ type: "adduser", user, pass, sub: subName, expiry });
        await interaction.editReply({ embeds: [okEmbed("User Created", `Created user **${user}** with sub **${subName}** (${expiry}d).`)] });
        break;
      }
      case "info": {
        const user = interaction.options.getString("user", true).trim();
        const res = await client.users.getData({ type: "userdata", user });
        await interaction.editReply({ embeds: [buildUserInfoEmbed(appName, user, res.data)] });
        break;
      }
      case "list": {
        const res = await client.users.getUsernames();
        await sendDataEmbed(interaction, `${appName} — Usernames`, res.data, "usernames.json");
        break;
      }
      case "verify": {
        const user = interaction.options.getString("user", true).trim();
        const res = await client.users.verify({ user });
        await sendDataEmbed(interaction, `Verify User — ${user}`, res.data, "verify-user.json");
        break;
      }
      case "delete": {
        const user = interaction.options.getString("user", true).trim();
        await client.users.delete({ user });
        await interaction.editReply({ embeds: [okEmbed("User Deleted", `Deleted user **${user}**.`)] });
        break;
      }
      case "delete-expired": {
        await client.users.deleteExpired();
        await interaction.editReply({ embeds: [okEmbed("Expired Users Deleted", "All expired users were deleted.")] });
        break;
      }
      case "delete-all": {
        await client.users.deleteAll();
        await interaction.editReply({ embeds: [okEmbed("All Users Deleted", "All users were deleted.")] });
        break;
      }
      case "ban": {
        const user = interaction.options.getString("user", true).trim();
        const reason = interaction.options.getString("reason", true).trim();
        await client.users.ban({ user, reason });
        await interaction.editReply({ embeds: [okEmbed("User Banned", `Banned **${user}** (${reason}).`)] });
        break;
      }
      case "unban": {
        const user = interaction.options.getString("user", true).trim();
        await client.users.unban({ user });
        await interaction.editReply({ embeds: [okEmbed("User Unbanned", `Unbanned **${user}**.`)] });
        break;
      }
      case "pause": {
        const user = interaction.options.getString("user", true).trim();
        await client.users.pause({ user });
        await interaction.editReply({ embeds: [okEmbed("User Paused", `Paused **${user}**.`)] });
        break;
      }
      case "unpause": {
        const user = interaction.options.getString("user", true).trim();
        await client.users.unpause({ user });
        await interaction.editReply({ embeds: [okEmbed("User Unpaused", `Unpaused **${user}**.`)] });
        break;
      }
      case "reset": {
        const user = interaction.options.getString("user", true).trim();
        await client.users.reset({ user });
        await interaction.editReply({ embeds: [okEmbed("HWID Reset", `Reset HWID for **${user}**.`)] });
        break;
      }
      case "reset-all": {
        await client.users.resetAll();
        await interaction.editReply({ embeds: [okEmbed("All HWIDs Reset", "Reset HWIDs for all users.")] });
        break;
      }
      case "add-hwid": {
        const user = interaction.options.getString("user", true).trim();
        const hwid = interaction.options.getString("hwid", true).trim();
        await client.users.createHwid({ user, hwid });
        await interaction.editReply({ embeds: [okEmbed("HWID Added", `Added HWID \`${hwid}\` to **${user}**.`)] });
        break;
      }
      case "del-hwid": {
        const hwid = interaction.options.getString("hwid", true).trim();
        await client.users.deleteHwid({ hwid });
        await interaction.editReply({ embeds: [okEmbed("HWID Deleted", `Deleted HWID \`${hwid}\`.`)] });
        break;
      }
      case "cooldown": {
        const user = interaction.options.getString("user", true).trim();
        const cooldown = interaction.options.getInteger("cooldown", true);
        await client.users.setCooldown({ user, cooldown });
        await interaction.editReply({ embeds: [okEmbed("Cooldown Updated", `Set HWID cooldown for **${user}** to ${cooldown}s.`)] });
        break;
      }
      case "subtract": {
        const user = interaction.options.getString("user", true).trim();
        const subName = interaction.options.getString("sub", true).trim();
        const seconds = interaction.options.getInteger("seconds", true);
        await client.users.subtract({ user, sub: subName, seconds });
        await interaction.editReply({ embeds: [okEmbed("Time Subtracted", `Subtracted ${seconds}s from **${user}** (${subName}).`)] });
        break;
      }
      case "subscription": {
        const user = interaction.options.getString("user", true).trim();
        const res = await client.users.getSubscription({ user });
        await sendDataEmbed(interaction, `Subscription — ${user}`, res.data, `sub-${user}.json`);
        break;
      }
      case "reset-password": {
        const user = interaction.options.getString("user", true).trim();
        const pass = interaction.options.getString("pass", true);
        await client.users.resetPassword({ user, pass });
        await interaction.editReply({ embeds: [okEmbed("Password Reset", `Updated password for **${user}**.`)] });
        break;
      }
      case "update-username": {
        const currentUsername = interaction.options.getString("current", true).trim();
        const newUsername = interaction.options.getString("new", true).trim();
        await client.users.updateUsername({ currentUsername, newUsername });
        await interaction.editReply({ embeds: [okEmbed("Username Updated", `Renamed **${currentUsername}** to **${newUsername}**.`)] });
        break;
      }
      case "update-email": {
        const user = interaction.options.getString("user", true).trim();
        const email = interaction.options.getString("email", true).trim();
        await client.users.updateEmail({ user, email });
        await interaction.editReply({ embeds: [okEmbed("Email Updated", `Updated email for **${user}** to \`${email}\`.`)] });
        break;
      }
    }
  });
}
