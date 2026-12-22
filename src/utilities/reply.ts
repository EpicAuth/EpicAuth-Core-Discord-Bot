import {
  AttachmentBuilder,
  EmbedBuilder,
  MessageFlags,
  type ChatInputCommandInteraction,
  type InteractionEditReplyOptions,
  type InteractionReplyOptions,
  type RepliableInteraction,
} from "discord.js";

export const COLORS = {
  primary: 0x5865f2,
  success: 0x57f287,
  warning: 0xfee75c,
  error: 0xed4245,
} as const;

export const BOT_FOOTER = "EpicAuth Discord Bot";

export function okEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(title)
    .setFooter({ text: BOT_FOOTER })
    .setTimestamp();
  if (description) embed.setDescription(description);
  return embed;
}

export function infoEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(title)
    .setFooter({ text: BOT_FOOTER })
    .setTimestamp();
  if (description) embed.setDescription(description);
  return embed;
}

export function errEmbed(title: string, description?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS.error)
    .setTitle(title)
    .setFooter({ text: BOT_FOOTER })
    .setTimestamp();
  if (description) embed.setDescription(description);
  return embed;
}

export async function deferEphemeral(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
}

export async function respond(
  interaction: RepliableInteraction,
  options: Omit<InteractionReplyOptions, "flags"> & { ephemeral?: boolean },
): Promise<void> {
  const { ephemeral = true, ...rest } = options;
  const flags = ephemeral ? MessageFlags.Ephemeral : undefined;

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(rest as InteractionEditReplyOptions);
  } else {
    await interaction.reply({ ...rest, ...(flags ? { flags } : {}) });
  }
}

const KNOWN_LABELS: Record<string, string> = {
  ownerid: "Owner ID",
  secret: "Secret",
  appdetails: "App Details",
  totalkeys: "Total Keys",
  totalaccs: "Total Accounts",
  createdby: "Created By",
  creationdate: "Created At",
  usedby: "Used By",
  usedon: "Used On",
  lastlogin: "Last Login",
  hwid: "HWID",
  ip: "IP Address",
  sessid: "Session ID",
  varid: "Variable ID",
  webid: "Webhook ID",
  short_baselink: "Webhook URL",
  baseurl: "URL",
  pcuser: "PC User",
  logdata: "Log Data",
  keylevels: "Key Levels",
  resellerstore: "Reseller Store",
  hwidcheck: "HWID Check",
  ver: "Version",
};

const CODE_KEYS = new Set([
  "key",
  "id",
  "ownerid",
  "secret",
  "hash",
  "hwid",
  "ip",
  "sessid",
  "varid",
  "webid",
  "fileid",
  "sellerkey",
]);

const TIMESTAMP_KEYS = new Set([
  "creationdate",
  "createdate",
  "usedon",
  "expiry",
  "expires",
  "lastlogin",
  "timestamp",
  "date",
]);

function formatLabel(raw: string): string {
  const lower = raw.toLowerCase();
  if (KNOWN_LABELS[lower]) return KNOWN_LABELS[lower];
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "✅ Yes" : "❌ No";

  const lowerKey = key.toLowerCase();

  if (typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))) {
    const num = Number(value);
    if (TIMESTAMP_KEYS.has(lowerKey) && num >= 1_400_000_000 && num <= 2_600_000_000) {
      return `<t:${num}:f>`;
    }
  }

  if (typeof value === "object") {
    const compact = JSON.stringify(value);
    return compact.length > 200 ? `${compact.slice(0, 197)}...` : `\`${compact}\``;
  }

  const str = String(value);
  if (CODE_KEYS.has(lowerKey) && str.length <= 120) {
    return `\`${str}\``;
  }
  return str.length > 1000 ? `${str.slice(0, 997)}...` : str;
}

function unwrapPayload(payload: unknown): { data: unknown; message?: string } {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { data: payload };
  }

  const record = { ...(payload as Record<string, unknown>) };
  const message = typeof record.message === "string" ? record.message : undefined;
  delete record.success;
  delete record.message;

  const keys = Object.keys(record);
  if (keys.length === 1) {
    const onlyKey = keys[0]!;
    const inner = record[onlyKey];
    if (inner && typeof inner === "object") {
      return { data: inner, message };
    }
  }

  if (keys.length === 0 && message) {
    return { data: message };
  }

  return { data: record, message };
}

function getItemTitle(item: Record<string, unknown>, index: number): string {
  const candidate =
    item.key ??
    item.user ??
    item.username ??
    item.name ??
    item.varid ??
    item.webid ??
    item.id ??
    item.text ??
    item.ip ??
    item.hwid;

  if (candidate !== undefined && candidate !== null && String(candidate).trim() !== "") {
    return `#${index + 1} • ${String(candidate).slice(0, 200)}`;
  }
  return `Item #${index + 1}`;
}

export async function sendDataEmbed(
  interaction: ChatInputCommandInteraction,
  title: string,
  payload: unknown,
  filename = "details.json",
): Promise<void> {
  const { data, message } = unwrapPayload(payload);
  const embed = infoEmbed(title);
  if (message) embed.setDescription(message);

  let extraFile: AttachmentBuilder | undefined;

  if (data === null || data === undefined) {
    embed.setDescription(message ?? "No data returned.");
  } else if (typeof data !== "object") {
    embed.setDescription(String(data));
  } else if (Array.isArray(data)) {
    if (data.length === 0) {
      embed.setDescription("No items found.");
    } else if (typeof data[0] !== "object" || data[0] === null) {
      const maxItems = 40;
      const shown = data.slice(0, maxItems).map((v) => `• \`${String(v)}\``);
      if (data.length > maxItems) {
        shown.push(`\n*...and ${data.length - maxItems} more (see attached file).*`);
        extraFile = new AttachmentBuilder(Buffer.from(data.map(String).join("\n"), "utf8"), {
          name: filename.replace(/\.json$/i, ".txt"),
        });
      }
      embed.setDescription(shown.join("\n").slice(0, 4000));
      embed.setFooter({ text: `${BOT_FOOTER} • Total: ${data.length}` });
    } else {
      const maxItems = 12;
      const items = data.slice(0, maxItems) as Record<string, unknown>[];
      for (let i = 0; i < items.length; i++) {
        const item = items[i]!;
        const lines = Object.entries(item)
          .slice(0, 8)
          .map(([k, v]) => `**${formatLabel(k)}:** ${formatValue(k, v)}`);
        const value = lines.join("\n") || "—";
        embed.addFields({
          name: getItemTitle(item, i),
          value: value.slice(0, 1024),
          inline: false,
        });
      }
      if (data.length > maxItems) {
        embed.setFooter({ text: `${BOT_FOOTER} • Showing ${maxItems} of ${data.length} items` });
        extraFile = new AttachmentBuilder(Buffer.from(JSON.stringify(data, null, 2), "utf8"), {
          name: filename,
        });
      } else {
        embed.setFooter({ text: `${BOT_FOOTER} • Total: ${data.length}` });
      }
    }
  } else {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) {
      embed.setDescription(message ?? "Done.");
    } else {
      const fieldEntries = entries.slice(0, 24);
      for (const [k, v] of fieldEntries) {
        const formatted = formatValue(k, v);
        embed.addFields({
          name: formatLabel(k),
          value: formatted.slice(0, 1024),
          inline: formatted.length <= 42 && !formatted.includes("\n"),
        });
      }
      if (entries.length > 24) {
        embed.setFooter({ text: `${BOT_FOOTER} • Showing 24 of ${entries.length} fields` });
        extraFile = new AttachmentBuilder(Buffer.from(JSON.stringify(data, null, 2), "utf8"), {
          name: filename,
        });
      }
    }
  }

  await respond(interaction, {
    embeds: [embed],
    ...(extraFile ? { files: [extraFile] } : {}),
  });
}
