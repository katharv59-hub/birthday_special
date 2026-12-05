import crypto from "crypto";

export function safeTokenMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function safeNormalizedSecretMatch(a: string, b: string): boolean {
  const hashA = crypto
    .createHash("sha256")
    .update(a.trim().toLowerCase())
    .digest();
  const hashB = crypto
    .createHash("sha256")
    .update(b.trim().toLowerCase())
    .digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
