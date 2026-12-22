import { SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { deferEphemeral, okEmbed, sendDataEmbed } from "../utilities/reply";
import { withSeller } from "../utilities/seller";

export const data = new SlashCommandBuilder()
  .setName("account")
  .setDescription("Manage team accounts and reseller balances")
  .addSubcommand((sub) =>
    sub
      .setName("create")
      .setDescription("Create a team/reseller account")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true))
      .addStringOption((opt) =>
        opt
          .setName("role")
          .setDescription("Account role")
          .setRequired(true)
          .addChoices(
            { name: "Seller", value: "seller" },
            { name: "Reseller", value: "reseller" },
            { name: "Developer", value: "developer" },
            { name: "Manager", value: "manager" },
            { name: "Tester", value: "tester" },
          ),
      )
      .addStringOption((opt) => opt.setName("email").setDescription("Email").setRequired(true))
      .addStringOption((opt) => opt.setName("pass").setDescription("Password").setRequired(true))
      .addStringOption((opt) => opt.setName("keylevels").setDescription("Allowed key levels").setRequired(true))
      .addStringOption((opt) => opt.setName("perms").setDescription("Optional permissions").setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("delete")
      .setDescription("Delete a team account")
      .addStringOption((opt) => opt.setName("user").setDescription("Username").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("balance")
      .setDescription("Get a team account's balance")
      .addStringOption((opt) => opt.setName("username").setDescription("Username").setRequired(true))
      .addStringOption((opt) => opt.setName("appname").setDescription("Application name").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("set-balance")
      .setDescription("Set a team account's key balance")
      .addStringOption((opt) => opt.setName("username").setDescription("Username").setRequired(true))
      .addIntegerOption((opt) => opt.setName("day").setDescription("Day keys").setRequired(false))
      .addIntegerOption((opt) => opt.setName("week").setDescription("Week keys").setRequired(false))
      .addIntegerOption((opt) => opt.setName("month").setDescription("Month keys").setRequired(false))
      .addIntegerOption((opt) => opt.setName("lifetime").setDescription("Lifetime keys").setRequired(false)),
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  await deferEphemeral(interaction);

  await withSeller(interaction, async ({ client }) => {
    switch (sub) {
      case "create": {
        const user = interaction.options.getString("user", true).trim();
        const role = interaction.options.getString("role", true) as
          | "seller"
          | "reseller"
          | "developer"
          | "manager"
          | "tester";
        const email = interaction.options.getString("email", true).trim();
        const pass = interaction.options.getString("pass", true);
        const keylevels = interaction.options.getString("keylevels", true).trim();
        const perms = interaction.options.getString("perms")?.trim();
        await client.accounts.create({
          user,
          role,
          email,
          pass,
          keylevels,
          ...(perms ? { perms } : {}),
        });
        await interaction.editReply({ embeds: [okEmbed("Account Created", `Created **${role}** account **${user}**.`)] });
        break;
      }
      case "delete": {
        const user = interaction.options.getString("user", true).trim();
        await client.accounts.delete({ user });
        await interaction.editReply({ embeds: [okEmbed("Account Deleted", `Deleted account **${user}**.`)] });
        break;
      }
      case "balance": {
        const username = interaction.options.getString("username", true).trim();
        const appname = interaction.options.getString("appname", true).trim();
        const res = await client.accounts.getBalance({ username, appname });
        await sendDataEmbed(interaction, `Balance — ${username}`, res.data, "balance.json");
        break;
      }
      case "set-balance": {
        const username = interaction.options.getString("username", true).trim();
        const day = interaction.options.getInteger("day") ?? undefined;
        const week = interaction.options.getInteger("week") ?? undefined;
        const month = interaction.options.getInteger("month") ?? undefined;
        const lifetime = interaction.options.getInteger("lifetime") ?? undefined;
        await client.accounts.setBalance({
          username,
          ...(day !== undefined ? { day } : {}),
          ...(week !== undefined ? { week } : {}),
          ...(month !== undefined ? { month } : {}),
          ...(lifetime !== undefined ? { lifetime } : {}),
        });
        await interaction.editReply({ embeds: [okEmbed("Balance Updated", `Updated key balance for **${username}**.`)] });
        break;
      }
    }
  });
}
