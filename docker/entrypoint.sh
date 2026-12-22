#!/bin/sh
set -e

echo "epicauth-discord-bot: applying database migrations"
bun run db:deploy

echo "epicauth-discord-bot: starting"
exec "$@"
