export default {
  api: {
    baseUrl: process.env.EPICAUTH_API_URL ?? "https://epicauth.cc/api/seller",
  },
  database: {
    url: process.env.DATABASE_URL ?? "file:./prisma/epicauth.db",
  },
  discord: {
    token: process.env.DISCORD_TOKEN ?? "",
    clientId: process.env.DISCORD_CLIENT_ID ?? "",
    guildId: process.env.DISCORD_GUILD_ID ?? "",
  },
};
