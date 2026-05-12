import { randomBytes, scryptSync } from "node:crypto";

const credential = process.env.SEED_USER_PASSWORD ?? process.argv[2];

if (!credential) {
  console.error("Set SEED_USER_PASSWORD or pass the seed credential as the first argument.");
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(credential, salt, 64, { N: 16_384, r: 8, p: 1 });
const envSafeHash = `scrypt$N=16384,r=8,p=1$${salt.toString("base64")}$${hash.toString("base64")}`
  .split("$")
  .join("$$");

console.log(`SEED_USER_PASSWORD_HASH=${envSafeHash}`);
