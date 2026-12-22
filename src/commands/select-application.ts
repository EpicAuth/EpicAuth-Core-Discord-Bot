import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import { BOT_FOOTER, errEmbed, infoEmbed, okEmbed, respond } from "../utilities/reply";
import { activeApplicationStore, applicationStore } from "../utilities/store";
import { prisma } from "../utilities/db";

export const data = new SlashCommandBuilder()
  .setName("select-application")
  .setDescription("Switch your active EpicAuth application");

export async function showApplicationButtons(
  interaction: ChatInputCommandInteraction,
  customIdPrefix: string,
  action: "select" | "remove",
): Promise<void> {
  const discordUserId = interaction.user.id;
  const apps = await applicationStore.list(discordUserId);

  if (apps.length === 0) {
    await respond(interaction, {
      embeds: [infoEmbed("No Applications", "You have no saved applications. Run `/seller add` first.")],
    });
    return;
  }

  const active = await activeApplicationStore.get(discordUserId);
  const visibleApps = apps.slice(0, 25);

  const lines = visibleApps.map((app, index) => {
    const isCurrent = active?.sellerKey === app.sellerKey;
    const masked = `${app.sellerKey.slice(0, 6)}...${app.sellerKey.slice(-4)}`;
    return `${index + 1}. **${app.name}** (\`${masked}\`)${isCurrent ? " — **Active**" : ""}`;
  });

  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  for (let i = 0; i < visibleApps.length; i += 5) {
    const chunk = visibleApps.slice(i, i + 5);
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      chunk.map((app) => {
        const isCurrent = active?.sellerKey === app.sellerKey;
        const style =
          action === "remove"
            ? ButtonStyle.Danger
            : isCurrent
              ? ButtonStyle.Success
              : ButtonStyle.Secondary;

        return new ButtonBuilder()
          .setCustomId(`${customIdPrefix}:${action}:${app.id}`)
          .setLabel(app.name.slice(0, 80))
          .setStyle(style);
      }),
    );
    rows.push(row);
  }

  const embed = infoEmbed(
    action === "select" ? "Select Active Application" : "Remove Application",
    `${lines.join("\n")}\n\n${
      action === "select"
        ? "Click a button below to switch your active application:"
        : "Click a button below to remove that application:"
    }`,
  );
  if (apps.length > 25) {
    embed.setFooter({ text: `${BOT_FOOTER} • Showing first 25 of ${apps.length} applications` });
  }

  await respond(interaction, {
    embeds: [embed],
    components: rows,
  });
}

export async function handleApplicationButton(
  interaction: ButtonInteraction,
  action: "select" | "remove",
  appId: string,
): Promise<void> {
  const discordUserId = interaction.user.id;
  const app = await prisma.application.findFirst({
    where: { id: appId, discordUserId },
  });

  if (!app) {
    await interaction.update({
      embeds: [errEmbed("Not Found", "That application is no longer saved.")],
      components: [],
    });
    return;
  }

  if (action === "select") {
    await applicationStore.activate(discordUserId, app.sellerKey);
    await interaction.update({
      embeds: [okEmbed("Application Activated", `**${app.name}** is now your active application.`)],
      components: [],
    });
    return;
  }

  const { wasActive } = await applicationStore.remove(discordUserId, app.sellerKey);
  await interaction.update({
    embeds: [
      okEmbed(
        "Application Removed",
        `**${app.name}** was removed.${wasActive ? " It was your active app, so please select another." : ""}`,
      ),
    ],
    components: [],
  });
}

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await showApplicationButtons(interaction, "select-application", "select");
}

export async function handleButton(interaction: ButtonInteraction): Promise<void> {
  const [, action, appId] = interaction.customId.split(":");
  if ((action === "select" || action === "remove") && appId) {
    await handleApplicationButton(interaction, action, appId);
  }
}
