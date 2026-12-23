import { Seller, SellerError } from "@epicauth/seller/v2";
import type { RepliableInteraction } from "discord.js";
import config from "../config";
import { errEmbed, respond } from "./reply";
import { activeApplicationStore, applicationStore } from "./store";

export function createSellerClient(sellerKey: string): Seller {
  return new Seller({
    sellerKey,
    baseUrl: config.api.baseUrl,
  });
}

export interface ResolvedSeller {
  discordUserId: string;
  sellerKey: string;
  appName: string;
  client: Seller;
}

export async function resolveSeller(interaction: RepliableInteraction): Promise<ResolvedSeller | null> {
  const discordUserId = interaction.user.id;
  const active = await activeApplicationStore.get(discordUserId);

  if (!active) {
    await respond(interaction, {
      embeds: [
        errEmbed(
          "No Active Application",
          "No seller key is currently selected. Run `/seller add` to add one or `/select-application` to switch.",
        ),
      ],
    });
    return null;
  }

  const app = await applicationStore.get(discordUserId, active.sellerKey);

  return {
    discordUserId,
    sellerKey: active.sellerKey,
    appName: app?.name ?? "Active App",
    client: createSellerClient(active.sellerKey),
  };
}

export function formatSellerError(error: unknown): string {
  if (error instanceof SellerError) {
    const status = error.status ? ` (HTTP ${error.status})` : "";
    return `${error.message}${status}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export async function withSeller(
  interaction: RepliableInteraction,
  handler: (ctx: ResolvedSeller) => Promise<void>,
): Promise<void> {
  const resolved = await resolveSeller(interaction);
  if (!resolved) return;

  try {
    await handler(resolved);
  } catch (error) {
    await respond(interaction, {
      embeds: [errEmbed("EpicAuth API Error", formatSellerError(error))],
    });
  }
}
