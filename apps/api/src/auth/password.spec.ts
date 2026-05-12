import { describe, expect, it } from "vitest";
import { scryptSync } from "node:crypto";
import { verifyPassword } from "./password";

const sampleCredential = ["unit", "test", "credential"].join("-");
const sampleHash = createHash(sampleCredential);

describe("verifyPassword", () => {
  it("accepts the matching credential", () => {
    expect(verifyPassword(sampleCredential, sampleHash)).toBe(true);
  });

  it("rejects invalid credentials", () => {
    expect(verifyPassword("invalid-credential", sampleHash)).toBe(false);
  });
});

function createHash(value: string): string {
  const salt = Buffer.alloc(16, 7);
  const hash = scryptSync(value, salt, 64, { N: 16_384, r: 8, p: 1 });
  return `scrypt$N=16384,r=8,p=1$${salt.toString("base64")}$${hash.toString("base64")}`;
}
