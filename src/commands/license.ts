import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { buildLicenseCreatedEmbed, buildLicenseInfoEmbed } from "../utilities/embeds";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";
import { licenseMaskStore } from "../utilities/store";

export const data = new SlashCommandBuilder()
  .setName("license")
  .setDescription("Manage license keys for the active application")
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Generate one or more license keys")
      .addIntegerOption((opt) => opt.setName("expiry").setDescription("Validity in days").setRequired(true).setMinValue(1))
      .addStringOption((opt) =>
        opt.setName("mask").setDescription("Key layout (use * for random char; omits = reuse saved mask)").setRequired(false),
      )
      .addStringOption((opt) =>
        opt
          .setName("character")
          .setDescription("Character set")
          .addChoices(
            { name: "Mixed case (1)", value: "1" },
            { name: "Uppercase (2)", value: "2" },
            { name: "Lowercase (3)", value: "3" },
          )
          .setRequired(false),
      )
      .addStringOption((opt) => opt.setName("amount").setDescription("Number of keys to generate").setRequired(false))
      .addStringOption((opt) => opt.setName("level").setDescription("Subscription level").setRequired(false))
      .addStringOption((opt) => opt.setName("note").setDescription("Optional note").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("info")
      .setDescription("Get details about a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("verify")
      .setDescription("Verify if a license key exists")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("list").setDescription("Fetch all license keys"))
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("delete-unused").setDescription("Delete all unused license keys"))
  .addSubcommand((sub) => sub.setName("delete-used").setDescription("Delete all used license keys"))
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete ALL license keys"))
  .addSubcommand((sub) =>
    sub
      .setName("ban")
      .setDescription("Ban a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true))
      .addStringOption((opt) => opt.setName("reason").setDescription("Ban reason").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("unban")
      .setDescription("Unban a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("setnote")
      .setDescription("Set a note on a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true))
      .addStringOption((opt) => opt.setName("note").setDescription("Note text").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("getnote")
      .setDescription("Get the note on a license key")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("extend-unused")
      .setDescription("Extend all unused license keys")
      .addIntegerOption((opt) => opt.setName("time").setDescription("Days to add").setRequired(false).setMinValue(1)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("extend-all")
      .setDescription("Extend all license keys")
      .addIntegerOption((opt) => opt.setName("time").setDescription("Days to add").setRequired(true).setMinValue(1))
      .addBooleanOption((opt) => opt.setName("active_only").setDescription("Only active keys?").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("assign")
      .setDescription("Assign a license key to a user")
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true))
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("activate")
      .setDescription("Activate a license key for a user")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("key").setDescription("License key").setRequired(true))
      .addStringOption((opt) => opt.setName("pass").setDescription("Password").setRequired(true))
      .addStringOption((opt) => opt.setName("hwid").setDescription("HWID").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, discordUserId, sellerKey, appName }) => {
    switch (sub) {
      case "create": {
        const expiry = interaction.options.getInteger("expiry", true);
        const inputMask = interaction.options.getString("mask")?.trim();
        const character = interaction.options.getString("character") ?? undefined;
        const amount = interaction.options.getString("amount")?.trim();
        const level = interaction.options.getString("level")?.trim();
        const note = interaction.options.getString("note")?.trim();

        let mask = inputMask;
        if (mask) {
          await licenseMaskStore.set(discordUserId, sellerKey, mask);
        } else {
          const saved = await licenseMaskStore.get(discordUserId, sellerKey);
          mask = saved?.mask;
        }

        const res = await client.keys.create({
          expiry,
          ...(mask ? { mask } : {}),
          ...(character ? { character } : {}),
          ...(amount ? { amount } : {}),
          ...(level ? { level } : {}),
          ...(note ? { note } : {}),
        });
        await interaction.editReply({
          embeds: [buildLicenseCreatedEmbed(appName, res.data, { expiry, mask, level, note })],
        });
        break;
      }
      case "info": {
        const key = interaction.options.getString("key", true).trim();
        const res = await client.keys.getInfo({ key });
        await interaction.editReply({ embeds: [buildLicenseInfoEmbed(appName, key, res.data)] });
        break;
      }
      case "verify": {
        const key = interaction.options.getString("key", true).trim();
        const res = await client.keys.verify({ key });
        await sendDataEmbed(interaction, `License Verify`, res.data, "license-verify.json");
        break;
      }
      case "list": {
        const res = await client.keys.getAll();
        await sendDataEmbed(interaction, `${appName} — All Licenses`, res.data, "licenses.json");
        break;
      }
      case "delete": {
        const key = interaction.options.getString("key", true).trim();
        await client.keys.delete({ key });
        await interaction.editReply({ embeds: [okEmbed("License Deleted", `Deleted license \`${key}\`.`)] });
        break;
      }
      case "delete-unused": {
        await client.keys.deleteUnused();
        await interaction.editReply({ embeds: [okEmbed("Unused Licenses Deleted", "All unused licenses were deleted.")] });
        break;
      }
      case "delete-used": {
        await client.keys.deleteUsed();
        await interaction.editReply({ embeds: [okEmbed("Used Licenses Deleted", "All used licenses were deleted.")] });
        break;
      }
      case "delete-all": {
        await client.keys.deleteAll();
        await interaction.editReply({ embeds: [okEmbed("All Licenses Deleted", "All licenses were deleted.")] });
        break;
      }
      case "ban": {
        const key = interaction.options.getString("key", true).trim();
        const reason = interaction.options.getString("reason", true).trim();
        await client.keys.ban({ key, reason });
        await interaction.editReply({ embeds: [okEmbed("License Banned", `Banned \`${key}\` (${reason}).`)] });
        break;
      }
      case "unban": {
        const key = interaction.options.getString("key", true).trim();
        await client.keys.unban({ key });
        await interaction.editReply({ embeds: [okEmbed("License Unbanned", `Unbanned \`${key}\`.`)] });
        break;
      }
      case "setnote": {
        const key = interaction.options.getString("key", true).trim();
        const note = interaction.options.getString("note", true).trim();
        await client.keys.setNote({ key, note });
        await interaction.editReply({ embeds: [okEmbed("Note Updated", `Updated note for \`${key}\`.`)] });
        break;
      }
      case "getnote": {
        const key = interaction.options.getString("key", true).trim();
        const res = await client.keys.getNote({ key });
        await sendDataEmbed(interaction, `License Note`, res.data, "license-note.json");
        break;
      }
      case "extend-unused": {
        const time = interaction.options.getInteger("time") ?? undefined;
        await client.keys.extendUnused(time !== undefined ? { time } : undefined);
        await interaction.editReply({ embeds: [okEmbed("Unused Licenses Extended", "Unused licenses have been extended.")] });
        break;
      }
      case "extend-all": {
        const time = interaction.options.getInteger("time", true);
        const activeOnly = interaction.options.getBoolean("active_only") ?? undefined;
        await client.keys.extendAll({ time, ...(activeOnly !== undefined ? { activeOnly } : {}) });
        await interaction.editReply({ embeds: [okEmbed("Licenses Extended", `Extended licenses by ${time} day(s).`)] });
        break;
      }
      case "assign": {
        const key = interaction.options.getString("key", true).trim();
        const user = interaction.options.getString("user", true).trim();
        await client.users.assignKey({ key, user });
        await interaction.editReply({ embeds: [okEmbed("License Assigned", `Assigned \`${key}\` to **${user}**.`)] });
        break;
      }
      case "activate": {
        const user = interaction.options.getString("user", true).trim();
        const key = interaction.options.getString("key", true).trim();
        const pass = interaction.options.getString("pass", true);
        const hwid = interaction.options.getString("hwid", true).trim();
        await client.users.activate({ user, key, pass, hwid });
        await interaction.editReply({ embeds: [okEmbed("License Activated", `Activated \`${key}\` for **${user}**.`)] });
        break;
      }
    }
  });
}
