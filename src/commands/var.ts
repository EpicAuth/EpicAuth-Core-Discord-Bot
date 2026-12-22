import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("var")
  .setDescription("Manage global application variables")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all global variables"))
  .addSubcommand((sub) =>
    sub
      .setName("get")
      .setDescription("Get a global variable")
      .addStringOption((opt) => opt.setName("name").setDescription("Variable name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a global variable")
      .addStringOption((opt) => opt.setName("name").setDescription("Variable name").setRequired(true))
      .addStringOption((opt) => opt.setName("data").setDescription("Variable value").setRequired(true))
      .addBooleanOption((opt) => opt.setName("authed").setDescription("Require authenticated user?").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update")
      .setDescription("Update a global variable")
      .addStringOption((opt) => opt.setName("varid").setDescription("Variable ID").setRequired(true))
      .addStringOption((opt) => opt.setName("data").setDescription("New value").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a global variable")
      .addStringOption((opt) => opt.setName("name").setDescription("Variable name").setRequired(true)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.vars.getAll({ type: "fetchallvars" });
        await sendDataEmbed(interaction, `${appName} — Variables`, res.data, "vars.json");
        break;
      }
      case "get": {
        const name = interaction.options.getString("name", true).trim();
        const res = await client.vars.get({ name });
        await sendDataEmbed(interaction, `Variable — ${name}`, res.data, `var-${name}.json`);
        break;
      }
      case "create": {
        const name = interaction.options.getString("name", true).trim();
        const value = interaction.options.getString("data", true);
        const authed = interaction.options.getBoolean("authed", true) ? 1 : 0;
        await client.vars.create({ type: "addvar", name, data: value, authed });
        await interaction.editReply({ embeds: [okEmbed("Variable Created", `Created variable \`${name}\`.`)] });
        break;
      }
      case "update": {
        const varid = interaction.options.getString("varid", true).trim();
        const value = interaction.options.getString("data", true);
        await client.vars.update({ varid, data: value });
        await interaction.editReply({ embeds: [okEmbed("Variable Updated", `Updated variable \`${varid}\`.`)] });
        break;
      }
      case "delete": {
        const name = interaction.options.getString("name", true).trim();
        await client.vars.delete({ name });
        await interaction.editReply({ embeds: [okEmbed("Variable Deleted", `Deleted variable \`${name}\`.`)] });
        break;
      }
    }
  });
}
