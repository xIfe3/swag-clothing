import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest } from "next/server";
import { getDatabase } from "@/server/db";
import { sendEmail } from "@/server/resend";

export const accountCookieName = "swag-session";
const sessionLifetimeDays = 30;
const codeLifetimeMinutes = 10;

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new AuthError("AUTH_SECRET must contain at least 32 characters.", 503);
  }
  return secret;
}

export function hashCode(email: string, code: string) {
  return createHmac("sha256", getAuthSecret())
    .update(`${email}:${code}`)
    .digest("hex");
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function constantTimeEqual(left: string, right: string) {
  const leftBytes = Buffer.from(left, "hex");
  const rightBytes = Buffer.from(right, "hex");
  return (
    leftBytes.length === rightBytes.length &&
    timingSafeEqual(leftBytes, rightBytes)
  );
}

export async function requestSignInCode(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const code = String(randomInt(100_000, 1_000_000));
  const codeHash = hashCode(normalizedEmail, code);
  const sql = getDatabase();
  const inserted = await sql<{ email: string }[]>`
    INSERT INTO auth_challenges (
      email, code_hash, expires_at, last_sent_at, attempts
    )
    VALUES (
      ${normalizedEmail}, ${codeHash},
      NOW() + (${codeLifetimeMinutes} * INTERVAL '1 minute'), NOW(), 0
    )
    ON CONFLICT (email) DO UPDATE
    SET code_hash = EXCLUDED.code_hash,
        expires_at = EXCLUDED.expires_at,
        last_sent_at = EXCLUDED.last_sent_at,
        attempts = 0
    WHERE auth_challenges.last_sent_at < NOW() - INTERVAL '60 seconds'
    RETURNING email
  `;
  if (!inserted[0]) {
    throw new AuthError("Wait one minute before requesting another code.", 429);
  }

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Your SWAG sign-in code",
      text: `Your sign-in code is ${code}. It expires in ${codeLifetimeMinutes} minutes. If you did not request it, you can ignore this email.`,
      html: `<p>Your sign-in code is:</p><p><strong style="display:inline-block; border:1px solid #963b32; padding:12px 16px; color:#111311; font-family:'Courier New',monospace; font-size:26px; letter-spacing:8px;">${code}</strong></p><p>It expires in ${codeLifetimeMinutes} minutes. If you did not request it, you can ignore this email.</p>`,
      idempotencyKey: `signin-${normalizedEmail}-${codeHash.slice(0, 24)}`,
    });
  } catch (issue) {
    await sql`
      DELETE FROM auth_challenges
      WHERE email = ${normalizedEmail} AND code_hash = ${codeHash}
    `;
    throw new AuthError(
      issue instanceof Error && issue.message.includes("not configured")
        ? issue.message
        : "A sign-in code could not be sent. Please try again.",
      issue instanceof Error && issue.message.includes("not configured")
        ? 503
        : 502,
    );
  }
}

export async function verifySignInCode(email: string, code: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const candidateHash = hashCode(normalizedEmail, code);
  const sql = getDatabase();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const rows = await sql.begin(async (transaction) => {
    const challenge = await transaction<
      { code_hash: string; expires_at: Date; attempts: number }[]
    >`
      SELECT code_hash, expires_at, attempts
      FROM auth_challenges
      WHERE email = ${normalizedEmail}
      FOR UPDATE
    `;
    const current = challenge[0];
    if (!current) return { error: "That code is invalid or expired." };
    if (current.expires_at.getTime() <= Date.now() || current.attempts >= 5) {
      await transaction`
        DELETE FROM auth_challenges WHERE email = ${normalizedEmail}
      `;
      return { error: "That code is invalid or expired." };
    }
    if (!constantTimeEqual(current.code_hash, candidateHash)) {
      await transaction`
        UPDATE auth_challenges
        SET attempts = attempts + 1
        WHERE email = ${normalizedEmail}
      `;
      return { error: "That code is invalid or expired." };
    }

    await transaction`
      DELETE FROM auth_challenges WHERE email = ${normalizedEmail}
    `;
    await transaction`
      INSERT INTO customers (email)
      VALUES (${normalizedEmail})
      ON CONFLICT (email) DO NOTHING
    `;
    await transaction`
      INSERT INTO customer_sessions (token_hash, email, expires_at)
      VALUES (
        ${tokenHash}, ${normalizedEmail},
        NOW() + (${sessionLifetimeDays} * INTERVAL '1 day')
      )
    `;
    return { email: normalizedEmail };
  });

  if (!("email" in rows)) {
    throw new AuthError(rows.error, 401);
  }
  return {
    email: rows.email,
    token,
    maxAge: sessionLifetimeDays * 24 * 60 * 60,
  };
}

export async function createSessionForEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const sql = getDatabase();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  await sql.begin(async (transaction) => {
    await transaction`
      INSERT INTO customers (email)
      VALUES (${normalizedEmail})
      ON CONFLICT (email) DO NOTHING
    `;
    await transaction`
      INSERT INTO customer_sessions (token_hash, email, expires_at)
      VALUES (
        ${tokenHash}, ${normalizedEmail},
        NOW() + (${sessionLifetimeDays} * INTERVAL '1 day')
      )
    `;
  });
  return {
    email: normalizedEmail,
    token,
    maxAge: sessionLifetimeDays * 24 * 60 * 60,
  };
}

export async function getSessionEmail(request: NextRequest) {
  return getSessionEmailFromToken(request.cookies.get(accountCookieName)?.value);
}

export async function getSessionEmailFromToken(token: string | undefined) {
  if (!token) return null;
  const sql = getDatabase();
  const rows = await sql<{ email: string }[]>`
    SELECT email FROM customer_sessions
    WHERE token_hash = ${hashSessionToken(token)}
      AND expires_at > NOW()
    LIMIT 1
  `;
  return rows[0]?.email ?? null;
}

export async function deleteSession(request: NextRequest) {
  const token = request.cookies.get(accountCookieName)?.value;
  if (!token) return;
  const sql = getDatabase();
  await sql`
    DELETE FROM customer_sessions
    WHERE token_hash = ${hashSessionToken(token)}
  `;
}
