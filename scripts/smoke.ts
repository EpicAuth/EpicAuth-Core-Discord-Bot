import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { disconnect } from "../src/utilities/db";
import { activeApplicationStore, applicationStore, licenseMaskStore } from "../src/utilities/store";

const files = await readdir("./src/commands");
let count = 0;

for (const f of files) {
  if (!f.endsWith(".ts")) continue;
  const mod = await import(join(process.cwd(), "src/commands", f));
  const json = mod.data.toJSON();
  if (!json.name) throw new Error(`Missing command name in ${f}`);
  count++;
}

console.log(`Verified ${count} slash command modules.`);

const uid = "smoke-test-user";
await applicationStore.save(uid, "test-seller-key", "Smoke App");
await applicationStore.activate(uid, "test-seller-key");
await licenseMaskStore.set(uid, "test-seller-key", "****-****");

const active = await activeApplicationStore.get(uid);
const mask = await licenseMaskStore.get(uid, "test-seller-key");
if (active?.sellerKey !== "test-seller-key" || mask?.mask !== "****-****") {
  throw new Error("Store smoke test failed");
}

await applicationStore.remove(uid, "test-seller-key");
await disconnect();
console.log("Prisma store smoke test passed.");
