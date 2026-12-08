import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const ORDER_ACCESS_TTL_SECONDS = 60 * 30;

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return secret;
}

export function assertOrderAccessConfigured() {
  getAuthSecret();
}

function sign(payload: string) {
  return createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
}

export function createOrderAccessToken(orderNumber: string) {
  const payload = `${orderNumber}.${Math.floor(Date.now() / 1000) + ORDER_ACCESS_TTL_SECONDS}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyOrderAccessToken(
  token: string | undefined,
  orderNumber: string,
) {
  if (!token) return false;
  const [tokenOrderNumber, expiryText, providedSignature, ...rest] =
    token.split(".");
  if (
    !tokenOrderNumber ||
    !expiryText ||
    !providedSignature ||
    rest.length > 0 ||
    tokenOrderNumber !== orderNumber
  ) {
    return false;
  }
  const expiry = Number(expiryText);
  if (!Number.isSafeInteger(expiry) || expiry < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = Buffer.from(sign(`${tokenOrderNumber}.${expiryText}`));
  const provided = Buffer.from(providedSignature);
  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided)
  );
}
