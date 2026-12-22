import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("uservar")
  .setDescription("Manage per-user variables")
  .addSubcommand((sub) =>
    sub
      .setName("get")
      .setDescription("Get a user variable")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("var").setDescription("Variable name").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("getall").setDescription("Fetch all user variables"))
  .addSubcommand((sub) =>
    sub
      .setName("set")
      .setDescription("Set a user variable")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("var").setDescription("Variable name").setRequired(true))
      .addStringOption((opt) => opt.setName("data").setDescription("Variable value").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a user variable")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("var").setDescription("Variable name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("mass-delete")
      .setDescription("Delete a variable across all users")
      .addStringOption((opt) => opt.setName("name").setDescription("Variable name").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "get": {
        const user = interaction.options.getString("user", true).trim();
        const varName = interaction.options.getString("var", true).trim();
        const res = await client.users.vars.get({ user, var: varName });
        await sendDataEmbed(interaction, `UserVar — ${user}/${varName}`, res.data, "uservar.json");
        break;
      }
      case "getall": {
        const res = await client.users.vars.getAll();
        await sendDataEmbed(interaction, `${appName} — All User Vars`, res.data, "uservars.json");
        break;
      }
      case "set": {
        const user = interaction.options.getString("user", true).trim();
        const varName = interaction.options.getString("var", true).trim();
        const value = interaction.options.getString("data", true);
        await client.users.vars.set({ user, var: varName, data: value });
        await interaction.editReply({ embeds: [okEmbed("User Variable Set", `Set \`${varName}\` for **${user}**.`)] });
        break;
      }
      case "delete": {
        const user = interaction.options.getString("user", true).trim();
        const varName = interaction.options.getString("var", true).trim();
        await client.users.vars.delete({ user, var: varName });
        await interaction.editReply({ embeds: [okEmbed("User Variable Deleted", `Deleted \`${varName}\` from **${user}**.`)] });
        break;
      }
      case "mass-delete": {
        const name = interaction.options.getString("name", true).trim();
        await client.users.vars.deleteAll({ name });
        await interaction.editReply({ embeds: [okEmbed("User Variable Mass Deleted", `Deleted \`${name}\` from all users.`)] });
        break;
      }
    }
  });
}
