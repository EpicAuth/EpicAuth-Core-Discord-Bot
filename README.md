# EpicAuth Seller Discord Bot

A Discord bot that drives the [EpicAuth](https://epicauth.cc) Seller API v2 using `@epicauth/seller`. Each slash command maps to EpicAuth seller endpoints; the bot keeps its own small SQLite database of which seller keys you have added and which application is currently active.

## Requirements

- [Bun](https://bun.sh) 1.4+
- A Discord bot token & application client ID from the [Discord Developer Portal](https://discord.com/developers/applications)

## Setup

```bash
cp .env.example .env      # fill in DISCORD_TOKEN and DISCORD_CLIENT_ID (and optional DISCORD_GUILD_ID)
bun install
bun run db:migrate        # creates prisma/epicauth.db and applies migrations
bun run start
```

Then run `/seller add` in Discord to validate, save, and activate your first seller key.

## Scripts

| Script | Purpose |
| --- | --- |
| `bun run start` | Run the bot |
| `bun run dev` | Run with hot reload |
| `bun run db:migrate` | Create/apply a migration from `prisma/schema.prisma` |
| `bun run db:deploy` | Apply existing migrations (production) |
| `bun run db:studio` | Browse the database |
| `bun run db:generate` | Regenerate the Prisma client |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run test:smoke` | Verify all slash command modules and exercise the Prisma store |

## Docker

```bash
cp .env.example .env        # set DISCORD_TOKEN and DISCORD_CLIENT_ID
docker compose up -d --build
docker compose logs -f
```

`docker-compose.yaml` runs one `bot` service. The SQLite file lives on a named volume (`bot-data`) mounted at `/data`, so it survives rebuilds and container replacement.

### Two different `DATABASE_URL` values, on purpose

| Where | Value | Meaning |
| --- | --- | --- |
| `.env` | `file:./prisma/epicauth.db` | relative to the project root, used when you run `bun run start` locally |
| `docker-compose.yaml` | `file:/data/epicauth.db` | absolute, inside the container, on the volume |

Compose injects `DATABASE_URL: file:/data/epicauth.db` directly so both the bot and `prisma migrate deploy` read the same file on the volume.

The entrypoint runs `prisma migrate deploy` before starting the bot, so the schema is always current and you never hand-apply SQL. Because `src/generated` is gitignored, the image runs `prisma generate` during the build.

Common commands:

```bash
docker compose logs -f          # follow logs
docker compose restart          # restart
docker compose down             # stop, keep the database
docker compose down --volumes   # stop and delete the database
```

Note for Windows contributors: `docker/entrypoint.sh` must keep LF endings so Linux does not reject the shebang. The build strips carriage returns, and `.gitattributes` pins `*.sh` to LF.

## Database

Storage is **Prisma 7.10.1** on SQLite via `@prisma/adapter-libsql` (which works natively under Bun without Node native `better-sqlite3` binding issues). Migrations live in `prisma/migrations` and are committed, so a fresh clone only needs `bun run db:migrate`.

### Schema

| Model | Holds |
| --- | --- |
| `Application` | Seller keys you added, with a local label |
| `ActiveApplication` | Which application is selected right now |
| `LicenseMask` | Last key layout you used, per application |

`Application` is unique on `(discordUserId, sellerKey)` and indexed on `discordUserId`. Discord user IDs are stored as `TEXT`.

## Layout

```
src/
  commands/       one slash command module per file
  interfaces/     Command interface types
  utilities/
    bot.ts        slash command loader, registration, interaction router
    db.ts         Prisma client singleton
    embeds.ts     rich Discord embed builders for app, license, and user views
    logger.ts     console logger
    reply.ts      ephemeral defer/reply helpers and generic embed formatter
    seller.ts     @epicauth/seller/v2 client resolver and error handling
    store.ts      Prisma data access layer
```

## Licence

Released under the **Elastic License 2.0** — full text in [LICENSE](LICENSE).

The restrictions that actually affect you as a user:

* you may not offer it to third parties as a hosted or managed service
* you may not remove, disable, or work around its licence-key functionality
* you may not remove or obscure the licensor's notices, and anyone you hand a copy to must receive these terms as well
* if you modify it, your modified copies must say that you modified them

Note that ELv2 is source-available, not open source — it was never approved by the OSI. Read [LICENSE](LICENSE) before relying on it.
