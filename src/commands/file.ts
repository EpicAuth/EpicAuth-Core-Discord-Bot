import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("file")
  .setDescription("Manage hosted files for the active application")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all files"))
  .addSubcommand((sub) =>
    sub
      .setName("get")
      .setDescription("Get a file by ID")
      .addStringOption((opt) => opt.setName("id").setDescription("File ID").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("upload")
      .setDescription("Upload a file URL")
      .addStringOption((opt) => opt.setName("url").setDescription("File URL").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("update")
      .setDescription("Update a file")
      .addStringOption((opt) => opt.setName("id").setDescription("File ID").setRequired(true))
      .addStringOption((opt) => opt.setName("url").setDescription("New file URL").setRequired(true))
      .addBooleanOption((opt) => opt.setName("authed").setDescription("Require authenticated user?").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a file")
      .addStringOption((opt) => opt.setName("fileid").setDescription("File ID").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete all files"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.files.getAll();
        await sendDataEmbed(interaction, `${appName} — Files`, res.data, "files.json");
        break;
      }
      case "get": {
        const id = interaction.options.getString("id", true).trim();
        const res = await client.files.get({ id });
        await sendDataEmbed(interaction, `File — ${id}`, res.data, `file-${id}.json`);
        break;
      }
      case "upload": {
        const url = interaction.options.getString("url", true).trim();
        await client.files.upload({ url });
        await interaction.editReply({ embeds: [okEmbed("File Uploaded", `Uploaded \`${url}\`.`)] });
        break;
      }
      case "update": {
        const id = interaction.options.getString("id", true).trim();
        const url = interaction.options.getString("url", true).trim();
        const authed = interaction.options.getBoolean("authed", true) ? 1 : 0;
        await client.files.update({ id, url, authed });
        await interaction.editReply({ embeds: [okEmbed("File Updated", `Updated file \`${id}\`.`)] });
        break;
      }
      case "delete": {
        const fileid = interaction.options.getString("fileid", true).trim();
        await client.files.delete({ fileid });
        await interaction.editReply({ embeds: [okEmbed("File Deleted", `Deleted file \`${fileid}\`.`)] });
        break;
      }
      case "delete-all": {
        await client.files.deleteAll();
        await interaction.editReply({ embeds: [okEmbed("Files Deleted", "All files were deleted.")] });
        break;
      }
    }
  });
}
