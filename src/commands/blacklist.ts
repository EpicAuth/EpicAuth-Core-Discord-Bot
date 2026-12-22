import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, errEmbed, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("blacklist")
  .setDescription("Manage HWID/IP blacklists for the active application")
  .addSubcommand((sub) => sub.setName("list").setDescription("List all blacklist entries"))
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Add an HWID or IP to the blacklist")
      .addStringOption((opt) => opt.setName("hwid").setDescription("HWID to blacklist").setRequired(false))
      .addStringOption((opt) => opt.setName("ip").setDescription("IP to blacklist").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Remove a blacklist entry")
      .addStringOption((opt) =>
        opt
          .setName("blacktype")
          .setDescription("Entry type")
          .setRequired(true)
          .addChoices(
            { name: "HWID", value: "hwid" },
            { name: "IP", value: "ip" },
            { name: "Country", value: "country" },
            { name: "Region", value: "region" },
            { name: "ASN", value: "asnum" },
          ),
      )
      .addStringOption((opt) => opt.setName("data").setDescription("Value to remove").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("delete-all").setDescription("Delete all blacklist entries"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client, appName }) => {
    switch (sub) {
      case "list": {
        const res = await client.blacklist.getAll();
        await sendDataEmbed(interaction, `${appName} — Blacklists`, res.data, "blacklists.json");
        break;
      }
      case "add": {
        const hwid = interaction.options.getString("hwid")?.trim();
        const ip = interaction.options.getString("ip")?.trim();
        if (!hwid && !ip) {
          await interaction.editReply({ embeds: [errEmbed("Missing Input", "Provide at least `hwid` or `ip`.")] });
          return;
        }
        await client.blacklist.create({ ...(hwid ? { hwid } : {}), ...(ip ? { ip } : {}) });
        await interaction.editReply({ embeds: [okEmbed("Blacklist Updated", `Added ${hwid ?? ip} to blacklist.`)] });
        break;
      }
      case "delete": {
        const blacktype = interaction.options.getString("blacktype", true) as
          | "hwid"
          | "ip"
          | "country"
          | "region"
          | "asnum";
        const value = interaction.options.getString("data", true).trim();
        await client.blacklist.delete({ blacktype, data: value });
        await interaction.editReply({ embeds: [okEmbed("Blacklist Entry Removed", `Removed ${blacktype}: \`${value}\`.`)] });
        break;
      }
      case "delete-all": {
        await client.blacklist.deleteAll();
        await interaction.editReply({ embeds: [okEmbed("Blacklists Cleared", "All blacklist entries were deleted.")] });
        break;
      }
    }
  });
}
