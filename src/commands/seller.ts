import {
  SlashCommandBuilder,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import { deferEphemeral, errEmbed, infoEmbed, okEmbed, respond } from "../utilities/reply";
import { createSellerClient, formatSellerError } from "../utilities/seller";
import { activeApplicationStore, applicationStore } from "../utilities/store";
import { handleApplicationButton, showApplicationButtons } from "./select-application";

export const data = new SlashCommandBuilder()
  .setName("seller")
  .setDescription("Manage your EpicAuth seller keys and active application")
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Validate, save, and activate a seller key")
      .addStringOption((opt) => opt.setName("name").setDescription("Local label for this application").setRequired(true))
      .addStringOption((opt) => opt.setName("key").setDescription("Your EpicAuth seller key").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("select").setDescription("Switch your active application"))
  .addSubcommand((sub) => sub.setName("list").setDescription("List all your saved applications"))
  .addSubcommand((sub) =>
    sub
      .setName("rename")
      .setDescription("Rename your currently active application")
      .addStringOption((opt) => opt.setName("name").setDescription("New local label").setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName("remove").setDescription("Remove a saved application"));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand(true);
  const discordUserId = interaction.user.id;

  if (sub === "add") {
    const name = interaction.options.getString("name", true).trim();
    const sellerKey = interaction.options.getString("key", true).trim();

    await deferEphemeral(interaction);

    try {
      const client = createSellerClient(sellerKey);
      await client.app.getDetails();
    } catch (error) {
      await respond(interaction, {
        embeds: [errEmbed("Invalid Seller Key", formatSellerError(error))],
      });
      return;
    }

    await applicationStore.save(discordUserId, sellerKey, name);
    await applicationStore.activate(discordUserId, sellerKey);

    await respond(interaction, {
      embeds: [okEmbed("Application Saved", `**${name}** has been validated, saved, and set as your active application.`)],
    });
    return;
  }

  if (sub === "list") {
    const [apps, active] = await Promise.all([
      applicationStore.list(discordUserId),
      activeApplicationStore.get(discordUserId),
    ]);

    if (apps.length === 0) {
      await respond(interaction, {
        embeds: [infoEmbed("No Applications", "You have no saved applications. Run `/seller add` to add one.")],
      });
      return;
    }

    const lines = apps.map((app, index) => {
      const isCurrent = active?.sellerKey === app.sellerKey;
      const masked = `${app.sellerKey.slice(0, 6)}...${app.sellerKey.slice(-4)}`;
      return `${index + 1}. **${app.name}** (\`${masked}\`)${isCurrent ? " — **Active**" : ""}`;
    });

    await respond(interaction, {
      embeds: [infoEmbed("Your Applications", lines.join("\n"))],
    });
    return;
  }

  if (sub === "rename") {
    const newName = interaction.options.getString("name", true).trim();
    const active = await activeApplicationStore.get(discordUserId);

    if (!active) {
      await respond(interaction, {
        embeds: [errEmbed("No Active Application", "Select an application first with `/select-application`.")],
      });
      return;
    }

    await applicationStore.rename(discordUserId, active.sellerKey, newName);
    await respond(interaction, {
      embeds: [okEmbed("Application Renamed", `Active application renamed to **${newName}**.`)],
    });
    return;
  }

  if (sub === "select" || sub === "remove") {
    await showApplicationButtons(interaction, "seller", sub);
  }
}

export async function handleButton(interaction: ButtonInteraction): Promise<void> {
  const [, action, appId] = interaction.customId.split(":");
  if ((action === "select" || action === "remove") && appId) {
    await handleApplicationButton(interaction, action, appId);
  }
}
