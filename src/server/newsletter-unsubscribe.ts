import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return secret;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function createNewsletterUnsubscribeSignature(email: string) {
  return createHmac("sha256", getSecret())
    .update(`newsletter-unsubscribe:${normalizeEmail(email)}`)
    .digest("hex");
}

export function verifyNewsletterUnsubscribeSignature(
  email: string,
  signature: string,
) {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(
    createNewsletterUnsubscribeSignature(email),
    "hex",
  );
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
