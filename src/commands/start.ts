import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../interfaces/Command";
import { infoEmbed, respond } from "../utilities/reply";
import { activeApplicationStore, applicationStore } from "../utilities/store";

export const data = new SlashCommandBuilder()
  .setName("start")
  .setDescription("Show your EpicAuth seller status and available commands");

export async function execute(interaction: Parameters<Command["execute"]>[0]): Promise<void> {
  const discordUserId = interaction.user.id;
  const [applications, active] = await Promise.all([
    applicationStore.list(discordUserId),
    activeApplicationStore.get(discordUserId),
  ]);

  const activeApp = active ? applications.find((a) => a.sellerKey === active.sellerKey) : undefined;

  const statusLine =
    applications.length === 0
      ? "You have no applications saved yet. Run `/seller add` to add your first seller key."
      : activeApp
        ? `Managing **${applications.length}** application(s). Active: **${activeApp.name}** (\`${activeApp.sellerKey.slice(0, 6)}...\`).`
        : `Managing **${applications.length}** application(s). No active app selected — run \`/select-application\`.`;

  await respond(interaction, {
    embeds: [
      infoEmbed("EpicAuth Seller Bot", statusLine).addFields(
        {
          name: "Seller Keys",
          value: "`/seller add`, `/select-application`, `/seller list`, `/seller rename`, `/seller remove`",
        },
        {
          name: "App & Licenses",
          value: "`/app`, `/license`, `/user`, `/uservar`, `/sub`",
        },
        {
          name: "Variables, Security & More",
          value: "`/var`, `/webhook`, `/file`, `/blacklist`, `/whitelist`, `/chat`, `/session`, `/log`, `/webloader`, `/account`",
        },
      ),
    ],
  });
}
