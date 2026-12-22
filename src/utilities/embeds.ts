import { EmbedBuilder } from "discord.js";
import { BOT_FOOTER, COLORS } from "./reply";

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as AnyRecord) : {};
}

function str(value: unknown, fallback = "—"): string {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

function num(value: unknown): string {
  if (value === null || value === undefined || value === "") return "0";
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString("en-US") : String(value);
}

function ts(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (Number.isFinite(n) && n >= 1_400_000_000 && n <= 2_600_000_000) {
    return `<t:${n}:f> (<t:${n}:R>)`;
  }
  return String(value);
}

function licenseStatusBadge(status: unknown): string {
  const s = String(status ?? "").toLowerCase();
  if (s.includes("ban")) return `🔴 ${str(status)}`;
  if (s.includes("pause")) return `🟡 ${str(status)}`;
  if (s.includes("not used") || s.includes("unused")) return `🟢 ${str(status)}`;
  if (s.includes("used") || s.includes("active")) return `🔵 ${str(status)}`;
  return str(status);
}

function baseEmbed(color: number, title: string, appName?: string): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setFooter({ text: BOT_FOOTER })
    .setTimestamp();
  if (appName) {
    embed.setAuthor({ name: `EpicAuth • ${appName}` });
  }
  return embed;
}

export function buildAppDetailsEmbed(appName: string, payload: unknown): EmbedBuilder {
  const root = asRecord(payload);
  const details = asRecord(root.appdetails ?? root);

  return baseEmbed(COLORS.primary, "Application Overview", appName).addFields(
    { name: "Name", value: `**${str(details.name, appName)}**`, inline: true },
    { name: "Version", value: `\`${str(details.version)}\``, inline: true },
    { name: "Owner ID", value: `\`${str(details.ownerid)}\``, inline: true },
    { name: "App Secret", value: `||\`${str(details.secret)}\`||`, inline: false },
  );
}

export function buildAppStatsEmbed(appName: string, payload: unknown): EmbedBuilder {
  const s = asRecord(payload);

  return baseEmbed(COLORS.primary, "Application Statistics", appName).addFields(
    {
      name: "Licenses",
      value: [
        `• **Total:** ${num(s.totalkeys)}`,
        `• **Unused:** ${num(s.unused)}`,
        `• **Used:** ${num(s.used)}`,
        `• **Paused:** ${num(s.paused)}`,
        `• **Banned:** ${num(s.banned)}`,
      ].join("\n"),
      inline: true,
    },
    {
      name: "Resources",
      value: [
        `• **Webhooks:** ${num(s.webhooks)}`,
        `• **Files:** ${num(s.files)}`,
        `• **Variables:** ${num(s.vars)}`,
      ].join("\n"),
      inline: true,
    },
    {
      name: "Accounts",
      value: [
        `• **Users:** ${num(s.totalaccs)}`,
        `• **Resellers:** ${num(s.resellers)}`,
        `• **Managers:** ${num(s.managers)}`,
      ].join("\n"),
      inline: true,
    },
  );
}

export function buildLicenseCreatedEmbed(
  appName: string,
  payload: unknown,
  meta: { expiry: number; mask?: string; level?: string; note?: string },
): EmbedBuilder {
  const data = asRecord(payload);
  const singleKey = typeof data.key === "string" ? data.key : undefined;
  const manyKeys = Array.isArray(data.keys) ? data.keys.map(String) : undefined;
  const keyBlock = singleKey
    ? `\`\`\`\n${singleKey}\n\`\`\``
    : manyKeys && manyKeys.length > 0
      ? `\`\`\`\n${manyKeys.slice(0, 20).join("\n")}\n\`\`\``
      : `\`\`\`json\n${JSON.stringify(payload, null, 2).slice(0, 900)}\n\`\`\``;

  const embed = baseEmbed(COLORS.success, "License Generated", appName)
    .setDescription(keyBlock)
    .addFields(
      { name: "Duration", value: `${meta.expiry} day(s)`, inline: true },
      { name: "Layout", value: meta.mask ? `\`${meta.mask}\`` : "Default", inline: true },
      { name: "Level", value: meta.level ? `\`${meta.level}\`` : "Default", inline: true },
    );

  if (meta.note) {
    embed.addFields({ name: "Note", value: meta.note, inline: false });
  }

  return embed;
}

export function buildLicenseInfoEmbed(appName: string, key: string, payload: unknown): EmbedBuilder {
  const root = asRecord(payload);
  const info = asRecord(root.info ?? root);

  return baseEmbed(COLORS.primary, "License Details", appName)
    .setDescription(`\`${key}\``)
    .addFields(
      { name: "Status", value: licenseStatusBadge(info.status), inline: true },
      { name: "Level", value: `\`${str(info.level)}\``, inline: true },
      { name: "Duration", value: str(info.duration), inline: true },
      { name: "Created By", value: str(info.createdby), inline: true },
      { name: "Created At", value: ts(info.creationdate), inline: true },
      { name: "Used By", value: str(info.usedby), inline: true },
      { name: "Used On", value: ts(info.usedon), inline: true },
      { name: "Note", value: str(info.note), inline: false },
    );
}

export function buildUserInfoEmbed(appName: string, username: string, payload: unknown): EmbedBuilder {
  const root = asRecord(payload);
  const u = asRecord(root.info ?? root.user ?? root);

  const subs = Array.isArray(u.subscriptions)
    ? u.subscriptions
        .slice(0, 5)
        .map((sub) => {
          const item = asRecord(sub);
          return `• **${str(item.subscription)}** — expires ${ts(item.expiry)}`;
        })
        .join("\n")
    : undefined;

  const embed = baseEmbed(COLORS.primary, `User Profile • ${username}`, appName).addFields(
    { name: "Username", value: `**${str(u.username, username)}**`, inline: true },
    { name: "HWID", value: u.hwid ? `\`${str(u.hwid)}\`` : "Not bound", inline: true },
    { name: "IP Address", value: u.ip ? `\`${str(u.ip)}\`` : "—", inline: true },
    { name: "Created At", value: ts(u.createdate), inline: true },
    { name: "Last Login", value: ts(u.lastlogin), inline: true },
    { name: "Banned", value: u.banned ? `🔴 ${str(u.banned)}` : "🟢 No", inline: true },
  );

  if (subs) {
    embed.addFields({ name: "Subscriptions", value: subs.slice(0, 1024), inline: false });
  }

  return embed;
}
