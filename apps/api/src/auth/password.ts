import { scryptSync, timingSafeEqual } from "node:crypto";

const PASSWORD_PREFIX = /^scrypt\$N=(\d+),r=(\d+),p=(\d+)\$(.+)\$(.+)$/;

export function verifyPassword(password: string, encodedHash: string): boolean {
  const match = PASSWORD_PREFIX.exec(encodedHash);
  if (!match) {
    return false;
  }

  const [, nValue, rValue, pValue, saltValue, hashValue] = match;
  const expected = Buffer.from(hashValue, "base64");
  const actual = scryptSync(password, Buffer.from(saltValue, "base64"), expected.length, {
    N: Number(nValue),
    r: Number(rValue),
    p: Number(pValue)
  });

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

